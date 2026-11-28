/**
 * services/crashReporter.ts
 *
 * Vendor-neutral crash reporting. A deployment enables it by setting
 * `EXPO_PUBLIC_CRASH_REPORT_URL` to the IDIF backend's `POST /crashes` route
 * (see `idif-backend/src/crash.ts`). The collector accepts the plain JSON
 * `CrashReport` body defined below, so no third-party vendor or DSN is needed.
 * Reports are queued in AsyncStorage first, so a crash while offline survives
 * until the next launch. Without a URL the module is a no-op, which keeps demo
 * and local builds silent. Production live builds require the URL; see
 * `scripts/release-check.ts`.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { CRASH_REPORT_URL } from '@/constants/config';

const QUEUE_KEY = 'idif_crash_queue_v1';
const MAX_QUEUED = 20;
const POST_TIMEOUT_MS = 5_000;
/**
 * How long a fatal error may wait for its report to reach AsyncStorage before
 * React Native's handler is allowed to terminate the process. The report is
 * persisted (not POSTed), so this only covers a local storage round-trip.
 */
export const FATAL_SAVE_TIMEOUT_MS = 750;

export type CrashSource = 'error-boundary' | 'global' | 'unhandled-rejection';

export interface CrashReport {
  message: string;
  stack?: string;
  componentStack?: string;
  source: CrashSource;
  ts: string;
  appVersion: string;
  build: string;
  platform: string;
  appEnv: string;
}

function toMessage(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return 'Unknown error';
  }
}

function toStack(error: unknown): string | undefined {
  return error instanceof Error ? error.stack : undefined;
}

async function readQueue(): Promise<CrashReport[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CrashReport[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: CrashReport[]): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(0, MAX_QUEUED)));
  } catch {
    // Reporting must never be the reason the app fails.
  }
}

/**
 * Serialize queue mutations. A startup flush and a fresh crash can overlap;
 * without this, the flush's final write could erase a report captured while it
 * was posting.
 */
let queueLock: Promise<void> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const result = queueLock.then(task, task);
  queueLock = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function reportKey(report: CrashReport): string {
  return `${report.ts}|${report.source}|${report.message}`;
}

async function appendReport(report: CrashReport): Promise<void> {
  await serialize(async () => {
    const queue = await readQueue();
    await writeQueue([report, ...queue]);
  });
}

function buildReport(
  error: unknown,
  source: CrashSource,
  context?: { componentStack?: string },
): CrashReport {
  return {
    message: toMessage(error),
    stack: toStack(error),
    componentStack: context?.componentStack,
    source,
    ts: new Date().toISOString(),
    appVersion: Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '0.0.0',
    build: String(Constants.nativeBuildVersion ?? ''),
    platform: Platform.OS,
    appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'production',
  };
}

interface CaptureOptions {
  /** Fatal handlers skip delivery: the process is about to end anyway. */
  flush?: boolean;
}

/** Queue one report and, unless asked not to, deliver it immediately. */
export async function captureCrash(
  error: unknown,
  source: CrashSource = 'global',
  context?: { componentStack?: string },
  options: CaptureOptions = {},
): Promise<void> {
  if (!CRASH_REPORT_URL) return;
  await appendReport(buildReport(error, source, context));
  if (options.flush !== false) await flushCrashReports();
}

/**
 * Wait for `promise`, but never longer than `ms`. Used before forwarding a
 * fatal error to React Native's terminating handler.
 */
function settleWithin(promise: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    let timer: ReturnType<typeof setTimeout>;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    timer = setTimeout(finish, ms);
    promise.then(finish, finish);
  });
}

/** POST queued reports oldest-last; keep anything that fails for next launch. */
export async function flushCrashReports(): Promise<void> {
  if (!CRASH_REPORT_URL) return;
  const queue = await readQueue();
  if (queue.length === 0) return;

  const delivered = new Set<string>();
  for (const report of queue) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), POST_TIMEOUT_MS);
    try {
      const response = await fetch(CRASH_REPORT_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(report),
        signal: controller.signal,
      });
      if (response.ok) delivered.add(reportKey(report));
    } catch {
      // Keep the report for the next launch.
    } finally {
      clearTimeout(timer);
    }
  }

  // Re-read under the lock: a crash captured while we were posting must stay
  // queued even if this flush fails.
  await serialize(async () => {
    const latest = await readQueue();
    await writeQueue(latest.filter((report) => !delivered.has(reportKey(report))));
  });
}

type GlobalErrorHandler = (error: Error, isFatal?: boolean) => void;
interface ErrorUtilsLike {
  getGlobalHandler?: () => GlobalErrorHandler;
  setGlobalHandler?: (handler: GlobalErrorHandler) => void;
}
interface HermesLike {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, error: unknown) => void;
    onHandled: (id: number) => void;
  }) => void;
}

let installed = false;

/**
 * Chain React Native's fatal-error handler and Hermes' promise-rejection
 * tracker, then flush anything queued from a previous launch. Idempotent.
 */
export function installCrashHandlers(): void {
  if (installed) return;
  // With no collector configured there is nothing to install. Returning before
  // touching ErrorUtils/Hermes also preserves React Native's own dev-time
  // unhandled-rejection warnings.
  if (!CRASH_REPORT_URL) return;
  installed = true;

  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (errorUtils?.setGlobalHandler) {
    const previous = errorUtils.getGlobalHandler?.();
    const forward = (error: Error, isFatal?: boolean) => {
      try {
        previous?.(error, isFatal);
      } catch {
        // A throwing previous handler must not stop crash reporting.
      }
    };

    errorUtils.setGlobalHandler((error, isFatal) => {
      if (isFatal) {
        // React Native terminates the process in the previous handler, so the
        // report has to be persisted first. Bound the wait so storage cannot
        // freeze the app on the way out, and still forward on a timeout.
        void settleWithin(
          captureCrash(error, 'global', undefined, { flush: false }),
          FATAL_SAVE_TIMEOUT_MS,
        ).then(() => forward(error, isFatal));
        return;
      }
      void captureCrash(error, 'global').catch(() => undefined);
      forward(error, isFatal);
    });
  }

  const hermes = (globalThis as { HermesInternal?: HermesLike }).HermesInternal;
  // In development React Native owns the rejection tracker and uses it for
  // LogBox warnings; replacing it would hide errors from developers.
  if (!__DEV__ && hermes?.enablePromiseRejectionTracker) {
    hermes.enablePromiseRejectionTracker({
      allRejections: true,
      onUnhandled: (_id, error) => {
        void captureCrash(error, 'unhandled-rejection').catch(() => undefined);
      },
      onHandled: () => undefined,
    });
  }

  if (!__DEV__ && typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('unhandledrejection', (event) => {
      const reason = (event as PromiseRejectionEvent).reason;
      void captureCrash(reason, 'unhandled-rejection').catch(() => undefined);
    });
  }

  void flushCrashReports();
}
