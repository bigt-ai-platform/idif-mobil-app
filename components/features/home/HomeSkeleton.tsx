import React from 'react';
import { View } from 'react-native';
import { Screen, Skeleton } from '@/components/ui';

export function HomeSkeleton({ appBar }: { appBar?: React.ReactNode }) {
  return (
    <Screen padded header={appBar}>
      <View className="gap-y-6 pt-3 pb-32">
        <Skeleton width="60%" height={32} />
        <View className="flex-row gap-x-2">
          <Skeleton width="30%" height={80} />
          <Skeleton width="30%" height={80} />
          <Skeleton width="30%" height={80} />
        </View>
        <Skeleton width="100%" height={120} />
        <Skeleton width="100%" height={180} />
      </View>
    </Screen>
  );
}
