/**
 * components/features/safety/RemovedContentPlaceholder.tsx
 * Tombstone component rendered in place of content that was removed via moderation.
 * Explicitly informs users that on-chain records remain intact.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { ShieldAlert } from 'lucide-react-native';
import { useT } from '@/hooks/useT';

export function RemovedContentPlaceholder() {
  const { t } = useT();

  return (
    <View className="my-2 p-4 rounded-xl bg-stone-900/60 border border-stone-800 flex-row items-center gap-3">
      <View className="w-8 h-8 rounded-full bg-stone-800 items-center justify-center">
        <ShieldAlert size={16} color="#A8A29E" />
      </View>
      <View className="flex-1">
        <Text className="text-stone-300 text-sm font-medium">
          {t('moderation.removedContent', 'This content was removed.')}
        </Text>
        <Text className="text-stone-500 text-xs mt-0.5">
          {t('moderation.removedNote', 'Chain records are not deleted.')}
        </Text>
      </View>
    </View>
  );
}
