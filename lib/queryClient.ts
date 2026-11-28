/**
 * lib/queryClient.ts
 *
 * Mobile-tuned React Query defaults. The bare `new QueryClient()` retries
 * failed requests three times with immediate stale data, which wastes battery
 * and data on flaky mobile networks. These defaults retry transient failures
 * only, keep fresh data for a minute, and let the app revalidate on reconnect
 * and when it returns to the foreground.
 */
import { QueryClient } from '@tanstack/react-query';

/** Retry network/5xx errors twice; never retry most 4xx responses. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  const status = (error as { status?: unknown } | null)?.status;
  if (
    typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    status !== 408 &&
    status !== 429
  ) {
    return false;
  }
  return true;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        refetchOnReconnect: true,
        refetchOnWindowFocus: true,
        networkMode: 'online',
      },
      mutations: {
        retry: 0,
        networkMode: 'online',
      },
    },
  });
}
