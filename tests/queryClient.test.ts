import { shouldRetry } from '@/lib/queryClient';

describe('React Query mobile defaults', () => {
  it('retries transient failures twice, then gives up', () => {
    expect(shouldRetry(0, new Error('network'))).toBe(true);
    expect(shouldRetry(1, new Error('network'))).toBe(true);
    expect(shouldRetry(2, new Error('network'))).toBe(false);
  });

  it('does not retry client errors', () => {
    expect(shouldRetry(0, { status: 400 })).toBe(false);
    expect(shouldRetry(0, { status: 401 })).toBe(false);
    expect(shouldRetry(0, { status: 404 })).toBe(false);
  });

  it('retries timeout and rate-limit responses', () => {
    expect(shouldRetry(0, { status: 408 })).toBe(true);
    expect(shouldRetry(0, { status: 429 })).toBe(true);
    expect(shouldRetry(0, { status: 503 })).toBe(true);
  });
});
