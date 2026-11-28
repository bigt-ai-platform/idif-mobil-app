/**
 * Crash reporting plumbing: no URL means no network traffic, a URL queues the
 * report first and clears it only after a successful POST.
 */

const QUEUE_KEY = 'idif_crash_queue_v1';

/** The AsyncStorage manual mock is a CommonJS module; re-require after resetModules. */
function storage(): {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  clear: () => Promise<void>;
} {
  return require('@react-native-async-storage/async-storage');
}

type GlobalWithTestHooks = typeof globalThis & {
  __DEV__?: boolean;
  ErrorUtils?: {
    getGlobalHandler?: () => (error: Error, isFatal?: boolean) => void;
    setGlobalHandler?: (handler: (error: Error, isFatal?: boolean) => void) => void;
  };
  HermesInternal?: {
    enablePromiseRejectionTracker?: (options: {
      allRejections: boolean;
      onUnhandled: (id: number, error: unknown) => void;
      onHandled: (id: number) => void;
    }) => void;
  };
};

function installHarness() {
  const previous = jest.fn();
  const setGlobalHandler = jest.fn();
  const enablePromiseRejectionTracker = jest.fn();
  const globals = globalThis as GlobalWithTestHooks;
  globals.ErrorUtils = {
    getGlobalHandler: () => previous,
    setGlobalHandler,
  };
  globals.HermesInternal = { enablePromiseRejectionTracker };
  return { previous, setGlobalHandler, enablePromiseRejectionTracker };
}

describe('crash reporter', () => {
  const ORIGINAL_ENV = { ...process.env };
  const globals = globalThis as GlobalWithTestHooks;
  const originalDev = globals.__DEV__;
  const originalErrorUtils = globals.ErrorUtils;
  const originalHermes = globals.HermesInternal;

  beforeEach(async () => {
    await storage().clear();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    globals.__DEV__ = originalDev;
    if (originalErrorUtils === undefined) delete globals.ErrorUtils;
    else globals.ErrorUtils = originalErrorUtils;
    if (originalHermes === undefined) delete globals.HermesInternal;
    else globals.HermesInternal = originalHermes;
    jest.useRealTimers();
    jest.resetModules();
    jest.restoreAllMocks();
  });

  it('stays silent when no endpoint is configured', async () => {
    delete process.env.EXPO_PUBLIC_CRASH_REPORT_URL;
    jest.resetModules();
    const fetchSpy = jest.spyOn(global, 'fetch');
    const { captureCrash } = require('@/services/crashReporter');
    await captureCrash(new Error('boom'), 'global');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await storage().getItem(QUEUE_KEY)).toBeNull();
  });

  it('posts a queued report and clears it on success', async () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    jest.resetModules();
    const fetchMock = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock as unknown as typeof fetch;

    const { captureCrash } = require('@/services/crashReporter');
    await captureCrash(new Error('kaboom'), 'error-boundary', { componentStack: '<App/>' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://idif.idif.app/crashes');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      message: 'kaboom',
      source: 'error-boundary',
      componentStack: '<App/>',
      platform: expect.any(String),
    });
    expect(await storage().getItem(QUEUE_KEY)).toBe('[]');
  });

  it('keeps the report when delivery fails', async () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    jest.resetModules();
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;

    const { captureCrash } = require('@/services/crashReporter');
    await captureCrash(new Error('later'), 'unhandled-rejection');

    const queued = JSON.parse((await storage().getItem(QUEUE_KEY)) ?? '[]');
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ message: 'later', source: 'unhandled-rejection' });
  });

  it('keeps a crash captured while an in-flight flush fails', async () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    jest.resetModules();
    let finishPost: (value: { ok: boolean }) => void = () => undefined;
    const post = new Promise<{ ok: boolean }>((resolve) => {
      finishPost = resolve;
    });
    global.fetch = jest.fn(() => post) as unknown as typeof fetch;
    const oldReport = {
      message: 'old crash',
      source: 'global',
      ts: '2026-01-01T00:00:00.000Z',
      appVersion: '1.0.0',
      build: '1',
      platform: 'android',
      appEnv: 'production',
    };
    await storage().setItem(QUEUE_KEY, JSON.stringify([oldReport]));

    const { captureCrash, flushCrashReports } = require('@/services/crashReporter');
    const flushing = flushCrashReports();
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await captureCrash(new Error('new crash'), 'global', undefined, { flush: false });
    finishPost({ ok: false });
    await flushing;

    const queued = JSON.parse((await storage().getItem(QUEUE_KEY)) ?? '[]');
    expect(queued.map((entry: { message: string }) => entry.message)).toEqual(
      expect.arrayContaining(['new crash', 'old crash']),
    );
  });

  it('does not replace React Native handlers when no endpoint is configured', () => {
    delete process.env.EXPO_PUBLIC_CRASH_REPORT_URL;
    jest.resetModules();
    const { previous, setGlobalHandler, enablePromiseRejectionTracker } = installHarness();
    const { installCrashHandlers } = require('@/services/crashReporter');

    installCrashHandlers();

    expect(setGlobalHandler).not.toHaveBeenCalled();
    expect(enablePromiseRejectionTracker).not.toHaveBeenCalled();
    expect(previous).not.toHaveBeenCalled();
  });

  it('keeps React Native dev rejection tracking in development builds', () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    (globalThis as GlobalWithTestHooks).__DEV__ = true;
    jest.resetModules();
    const { setGlobalHandler, enablePromiseRejectionTracker } = installHarness();
    const { installCrashHandlers } = require('@/services/crashReporter');

    installCrashHandlers();

    expect(setGlobalHandler).toHaveBeenCalledTimes(1);
    expect(enablePromiseRejectionTracker).not.toHaveBeenCalled();
  });

  it('persists a fatal report before forwarding, even when the previous handler throws', async () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    jest.resetModules();
    const { previous, setGlobalHandler } = installHarness();
    previous.mockImplementation(() => {
      throw new Error('native handler exits');
    });
    const { installCrashHandlers } = require('@/services/crashReporter');
    installCrashHandlers();

    const handler = setGlobalHandler.mock.calls[0][0] as (
      error: Error,
      isFatal?: boolean,
    ) => void;
    handler(new Error('fatal boom'), true);

    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    expect(previous).toHaveBeenCalledWith(expect.any(Error), true);
    const queued = JSON.parse((await storage().getItem(QUEUE_KEY)) ?? '[]');
    expect(queued[0]).toMatchObject({ message: 'fatal boom', source: 'global' });
  });

  it('forwards a fatal error at the deadline when storage never settles', async () => {
    process.env.EXPO_PUBLIC_CRASH_REPORT_URL = 'https://idif.idif.app/crashes';
    jest.useFakeTimers();
    jest.resetModules();
    const asyncStorage = require('@react-native-async-storage/async-storage');
    jest.spyOn(asyncStorage, 'getItem').mockReturnValue(new Promise(() => undefined));
    const { previous, setGlobalHandler } = installHarness();
    const { installCrashHandlers, FATAL_SAVE_TIMEOUT_MS } =
      require('@/services/crashReporter');
    installCrashHandlers();

    const handler = setGlobalHandler.mock.calls[0][0] as (
      error: Error,
      isFatal?: boolean,
    ) => void;
    handler(new Error('stuck storage'), true);

    expect(previous).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(FATAL_SAVE_TIMEOUT_MS);
    expect(previous).toHaveBeenCalledWith(expect.any(Error), true);
  });
});
