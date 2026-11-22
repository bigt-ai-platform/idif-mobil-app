/**
 * components/features/offline/OfflineBanner.tsx
 * Global offline warning banner rendered at the top of the viewport.
 * Non-intrusive hairline dark amber styling.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useT } from '@/hooks/useT';

export function OfflineBanner(): React.JSX.Element | null {
  const { isOffline } = useNetworkStatus();
  const { t } = useT();

  if (!isOffline) return null;

  return (
    <View
      className="bg-amber-950/90 border-b border-amber-500/40 px-4 py-2 flex-row items-center justify-center gap-x-2"
      accessibilityRole="alert"
      accessibilityLabel={t('offline.bannerMsg', "You are offline. Ledger anchoring is disabled.")}
    >
      <WifiOff size={14} color="#FFBB39" />
      <Text className="text-xs font-semibold text-amber-200">
        {t(
          'offline.bannerMsg',
          "You are offline. Ledger anchoring is disabled."
        )}
      </Text>
    </View>
  );
}
