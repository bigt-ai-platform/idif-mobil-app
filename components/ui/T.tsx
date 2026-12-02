import React from 'react';
import { useT } from '@/hooks/useT';

/**
 * Inline translated text.
 *
 * Used by the legacy hardcoded-copy cleanup: `<T k="auto.x">English</T>`
 * renders the locale value when present and falls back to the English child
 * otherwise. Keeping the fallback in the JSX means a missing translation never
 * renders a raw key.
 */
export function T({ k, children }: { k: string; children: string }): React.JSX.Element {
  const { t } = useT();
  return <>{t(k, children)}</>;
}
