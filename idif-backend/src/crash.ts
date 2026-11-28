/**
 * Crash report ingestion contract.
 *
 * The mobile app (`services/crashReporter.ts`) posts a vendor-neutral JSON
 * body to `EXPO_PUBLIC_CRASH_REPORT_URL`. Keeping the validation here means the
 * self-hosted collector and the app payload are tested against the same shape,
 * so a production release never depends on a third-party crash vendor or DSN.
 */

export const CRASH_SOURCES = [
  'error-boundary',
  'global',
  'unhandled-rejection',
] as const;

export type CrashSource = (typeof CRASH_SOURCES)[number];

export interface CrashReportInput {
  message: string;
  stack: string | null;
  componentStack: string | null;
  source: CrashSource;
  ts: string;
  appVersion: string;
  build: string | null;
  platform: string;
  appEnv: string;
}

export type CrashReportParseResult =
  | { ok: true; report: CrashReportInput }
  | { ok: false; error: string };

const MAX_LENGTHS = {
  message: 2_000,
  stack: 20_000,
  componentStack: 50_000,
  appVersion: 64,
  build: 64,
  platform: 32,
  appEnv: 32,
} as const;

function stringField(
  value: unknown,
  field: string,
  max: number,
  required: boolean,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return required
      ? { ok: false, error: `${field} is required` }
      : { ok: true, value: null };
  }
  if (typeof value !== 'string') {
    return { ok: false, error: `${field} must be a string` };
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    return { ok: false, error: `${field} is required` };
  }
  if (trimmed.length > max) {
    return { ok: false, error: `${field} exceeds ${max} characters` };
  }
  return { ok: true, value: trimmed.length > 0 ? trimmed : null };
}

/** Validate and normalise an untrusted collector request body. */
export function parseCrashReport(body: unknown): CrashReportParseResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'body must be a JSON object' };
  }
  const input = body as Record<string, unknown>;

  const message = stringField(input.message, 'message', MAX_LENGTHS.message, true);
  if (!message.ok) return message;

  const source = input.source;
  if (typeof source !== 'string' || !(CRASH_SOURCES as readonly string[]).includes(source)) {
    return {
      ok: false,
      error: `source must be one of ${CRASH_SOURCES.join('|')}`,
    };
  }

  const timestamp = stringField(input.ts, 'ts', 64, true);
  if (!timestamp.ok) return timestamp;
  const parsedTs = Date.parse(timestamp.value!);
  if (!Number.isFinite(parsedTs)) {
    return { ok: false, error: 'ts must be an ISO-8601 timestamp' };
  }

  const appVersion = stringField(
    input.appVersion,
    'appVersion',
    MAX_LENGTHS.appVersion,
    true,
  );
  if (!appVersion.ok) return appVersion;

  const platform = stringField(input.platform, 'platform', MAX_LENGTHS.platform, true);
  if (!platform.ok) return platform;

  const appEnv = stringField(input.appEnv, 'appEnv', MAX_LENGTHS.appEnv, true);
  if (!appEnv.ok) return appEnv;

  const stack = stringField(input.stack, 'stack', MAX_LENGTHS.stack, false);
  if (!stack.ok) return stack;

  const componentStack = stringField(
    input.componentStack,
    'componentStack',
    MAX_LENGTHS.componentStack,
    false,
  );
  if (!componentStack.ok) return componentStack;

  const build = stringField(input.build, 'build', MAX_LENGTHS.build, false);
  if (!build.ok) return build;

  return {
    ok: true,
    report: {
      message: message.value!,
      stack: stack.value,
      componentStack: componentStack.value,
      source: source as CrashSource,
      ts: new Date(parsedTs).toISOString(),
      appVersion: appVersion.value!,
      build: build.value,
      platform: platform.value!,
      appEnv: appEnv.value!,
    },
  };
}
