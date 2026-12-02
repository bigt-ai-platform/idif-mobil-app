/**
 * Pure guards for behaviour that must never leak into a production live build.
 * Keeping them side-effect free makes them directly testable under Jest, where
 * `__DEV__` and the backend mode are not configurable at runtime.
 */

/** Local seed data is only allowed in mock builds or developer builds. */
export function demoDataAllowed(
  demoDataEnabled: boolean,
  backendLive: boolean,
  isDev: boolean,
): boolean {
  return demoDataEnabled && !(backendLive && !isDev);
}

/** The simulated wallet fallback is a development aid, never a release feature. */
export function canSimulateWalletHandoff(
  backendLive: boolean,
  isDev: boolean,
): boolean {
  return !backendLive || isDev;
}

/**
 * The development KYC stub approves synchronously. A live release must never
 * complete a verification on the user's behalf, even if the backend is
 * misconfigured to return the stub provider.
 */
export function canAutoCompleteStubKyc(
  backendLive: boolean,
  isDev: boolean,
): boolean {
  // The live Playwright suite runs a production export with EXPO_PUBLIC_E2E=1;
  // release-check rejects that flag in a shipped build.
  return !backendLive || isDev || process.env.EXPO_PUBLIC_E2E === '1';
}
