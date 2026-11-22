/**
 * components/features/system/DemoModeBanner.tsx
 * Persistent warning banner shown on Home when DEMO_MODE is active.
 * Clarifies that operations use simulated mock delay and do not anchor to real mainnets.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Info } from 'lucide-react-native';
import { DEMO_MODE } from '@/constants/config';
import { useT } from '@/hooks/useT';

export function DemoModeBanner() {
  const { t } = useT();

  if (!DEMO_MODE) return null;

  return (
    <View className="mx-4 my-2 px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 flex-row items-center gap-2">
      <Info size={14} color="#FFBB39" />
      <Text className="text-stone-300 text-xs flex-1">
        {t('demo.banner', 'Demo build. Nothing is recorded on a real chain.')}
      </Text>
    </View>
  );
}
