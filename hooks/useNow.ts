/**
 * hooks/useNow.ts
 *
 * A stable "now" for status labels (expiry / due-date text). Reading
 * `Date.now()` directly during render makes components impure, which the React
 * Compiler rejects; a lazily initialised state value keeps render deterministic.
 * Screens that need a ticking clock should use an interval instead.
 */
import { useState } from 'react';

export function useNow(): number {
  const [now] = useState(() => Date.now());
  return now;
}
