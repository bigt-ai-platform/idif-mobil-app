/**
 * components/features/dev/DevOnly.tsx
 *
 * Renders developer-only screens in dev/demo builds and redirects everyone
 * else to the root route. Deep links such as `idif://dev/state-gallery` and
 * `/ui-kit` are reachable in production builds, so each dev route must use
 * this gate instead of relying on navigation being hidden.
 */
import React, { type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { DEV_TOOLS_ENABLED } from '@/constants/config';

interface DevOnlyProps {
  children: ReactNode;
  /** Overridable for tests; defaults to the build-time flag. */
  enabled?: boolean;
}

export function DevOnly({ children, enabled = DEV_TOOLS_ENABLED }: DevOnlyProps) {
  if (!enabled) return <Redirect href="/" />;
  return <>{children}</>;
}
