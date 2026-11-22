/**
 * components/features/system/UpdateRequiredScreen.tsx
 * Blocking screen displayed when the installed app version is lower than MIN_SUPPORTED_VERSION.
 * Directs user to Google Play Store listing.
 */

import React from 'react';
import { View, Text, Linking } from 'react-native';
import { ArrowUpCircle } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';
import { PLAY_STORE_URL, PLAY_STORE_URL_FALLBACK } from '@/constants/config';

export function UpdateRequiredScreen() {
  const { t } = useT();

  const handleUpdate = async () => {
    try {
      const canOpen = await Linking.canOpenURL(PLAY_STORE_URL);
      if (canOpen) {
        await Linking.openURL(PLAY_STORE_URL);
      } else {
        await Linking.openURL(PLAY_STORE_URL_FALLBACK);
      }
    } catch {
      await Linking.openURL(PLAY_STORE_URL_FALLBACK);
    }
  };

  return (
    <View className="flex-1 bg-stone-950 items-center justify-center px-6">
      <View className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-6">
        <ArrowUpCircle size={32} color="#FFBB39" />
      </View>

      <Text className="text-white text-xl font-bold text-center mb-3">
        {t('update.requiredTitle', 'Update required')}
      </Text>

      <Text className="text-stone-400 text-sm text-center leading-6 mb-8">
        {t(
          'update.requiredBody',
          'This version of the app is no longer supported. Please update to continue.'
        )}
      </Text>

      <Button
        label={t('update.updateButton', 'Update app')}
        onPress={handleUpdate}
        className="w-full"
      />
    </View>
  );
}
