import { useState, useCallback, useEffect } from 'react';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseAsyncReturn<T> extends AsyncState<T> {
  retry: () => void;
}

/**
 * Runs an async function, managing loading/error/data state.
 * Provides a retry() callback that re-runs the same function.
 *
 * @param fn  The async function to run. Must return a Promise<T>.
 * @param immediate  If true (default), runs on mount automatically.
 */
export function useAsync<T>(
  fn: () => Promise<T>,
  immediate = true
): UseAsyncReturn<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: immediate,
    error: null,
  });

  const execute = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fn();
      setState({ data, loading: false, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong.';
      setState({ data: null, loading: false, error: message });
    }
  }, [fn]);

  useEffect(() => {
    if (immediate) {
      void execute();
    }
  }, [execute, immediate]);

  return { ...state, retry: execute };
}
