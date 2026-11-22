/**
 * app/safety/blocked.tsx
 * Blocked users screen with unblock actions.
 */

import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { BlockedUsersList } from '@/components/features/safety/BlockedUsersList';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';

export default function BlockedUsersScreen() {
  const { t } = useT();
  const onBack = useSafeBack('/(tabs)/profile/settings');

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('block.blockedUsers', 'Blocked users')}
        onBack={onBack}
      />
      <View className="flex-1 px-4">
        <BlockedUsersList />
      </View>
    </SafeAreaView>
  );
}
