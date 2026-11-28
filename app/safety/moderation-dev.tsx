/**
 * app/safety/moderation-dev.tsx
 * Dev queue for inspecting and actions on content reports.
 */

import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { ModerationQueueDev } from '@/components/features/safety/ModerationQueueDev';
import { DevOnly } from '@/components/features/dev/DevOnly';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';

export default function ModerationDevScreen() {
  return (
    <DevOnly>
      <ModerationQueueScreen />
    </DevOnly>
  );
}

function ModerationQueueScreen() {
  const { t } = useT();
  const onBack = useSafeBack('/(tabs)/profile/settings');

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('moderation.queueTitle', 'Moderation queue (dev)')}
        onBack={onBack}
      />
      <View className="flex-1">
        <ModerationQueueDev />
      </View>
    </SafeAreaView>
  );
}
