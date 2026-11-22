import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useT } from '@/hooks/useT';

export type FeedTab = 'for-you' | 'following';

interface FeedSegmentsProps {
  activeTab: FeedTab;
  onChangeTab: (tab: FeedTab) => void;
}

export function FeedSegments({ activeTab, onChangeTab }: FeedSegmentsProps) {
  const { t } = useT();
  return (
    <View className="flex-row border-b border-border/40 pb-1">
      <Pressable
        onPress={() => onChangeTab('for-you')}
        className="mr-6 pb-2 relative"
      >
        <Text
          className={`text-base font-semibold ${
            activeTab === 'for-you' ? 'text-text' : 'text-muted'
          }`}
        >
          {t('feed.forYou', 'For You')}
        </Text>
        {activeTab === 'for-you' && (
          <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber" />
        )}
      </Pressable>

      <Pressable
        onPress={() => onChangeTab('following')}
        className="pb-2 relative"
      >
        <Text
          className={`text-base font-semibold ${
            activeTab === 'following' ? 'text-text' : 'text-muted'
          }`}
        >
          {t('feed.following', 'Following')}
        </Text>
        {activeTab === 'following' && (
          <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber" />
        )}
      </Pressable>
    </View>
  );
}
