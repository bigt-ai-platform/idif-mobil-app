/**
 * hooks/useSafeBack.ts
 * Returns a back handler that calls router.back() when there is a history entry,
 * or falls back to a provided route when the screen was opened cold (deep link).
 */

import { useCallback } from 'react';
import { useRouter, useNavigation } from 'expo-router';

export function useSafeBack(fallback: string = '/(tabs)'): () => void {
  const router = useRouter();
  const navigation = useNavigation();

  return useCallback(() => {
    if (router.canGoBack() || navigation.canGoBack()) {
      router.back();
    } else {
      router.replace(fallback as any);
    }
  }, [router, navigation, fallback]);
}
