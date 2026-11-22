/**
 * components/features/system/SoftUpdateBanner.tsx
 * Dismissible in-app banner notifying user that an optional update is available.
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { Sparkles, X } from 'lucide-react-native';
import { useT } from '@/hooks/useT';
import { PLAY_STORE_URL_FALLBACK } from '@/constants/config';

export function SoftUpdateBanner() {
  const { t } = useT();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const handleUpdate = () => {
    Linking.openURL(PLAY_STORE_URL_FALLBACK);
  };

  return (
    <View className="mx-4 my-2 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex-row items-center gap-3">
      <View className="w-8 h-8 rounded-full bg-amber-500/20 items-center justify-center">
        <Sparkles size={16} color="#FFBB39" />
      </View>

      <View className="flex-1">
        <Text className="text-white text-xs font-semibold">
          {t('update.softTitle', 'A new version is available')}
        </Text>
        <Text className="text-stone-300 text-xs mt-0.5">
          {t('update.softBody', 'Update for the latest features and fixes.')}
        </Text>
      </View>

      <TouchableOpacity
        onPress={handleUpdate}
        className="px-2.5 py-1.5 rounded-lg bg-amber-500 active:bg-amber-600"
      >
        <Text className="text-stone-950 text-xs font-bold">
          {t('update.updateButton', 'Update')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setDismissed(true)}
        hitSlop={8}
        className="p-1"
        accessibilityLabel={t('update.dismiss', 'Not now')}
      >
        <X size={16} color="#A8A29E" />
      </TouchableOpacity>
    </View>
  );
}
