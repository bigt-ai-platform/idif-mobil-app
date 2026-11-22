/**
 * Simulates network latency and optional failure for mock API calls.
 * Replace the body of each function with a real fetch() call later.
 */

/** Dev toggle: set to true to force all service calls to fail */
let __simulateFailure = false;

export function setSimulateFailure(fail: boolean): void {
  __simulateFailure = fail;
}

export function getSimulateFailure(): boolean {
  return __simulateFailure;
}

/**
 * Returns a promise that resolves after a random delay between min and max ms.
 * Rejects with a mock network error if __simulateFailure is true.
 */
export async function mockDelay<T>(
  value: T,
  minMs = 400,
  maxMs = 1200
): Promise<T> {
  const delay = Math.random() * (maxMs - minMs) + minMs;
  await new Promise<void>((resolve) => setTimeout(resolve, delay));
  if (__simulateFailure) {
    throw new Error('Simulated network failure. Please try again.');
  }
  return value;
}
