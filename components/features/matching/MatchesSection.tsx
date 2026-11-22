/**
 * components/features/matching/MatchesSection.tsx
 * "Recommended for you" section for Home Dashboard.
 * Top 3 rows, "See all" text link. Free users see count + PremiumLock.
 */

import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useMatches } from '@/hooks/useMatches';
import { Avatar } from '@/components/ui/Avatar';
import { ModelTag } from '@/components/ui/ModelTag';
import { ScorePill } from './ScorePill';
import { MatchesLocked } from './MatchesLocked';
import { MatchesSkeleton } from './MatchesSkeleton';
import { useT } from '@/hooks/useT';

export function MatchesSection(): React.JSX.Element | null {
  const router = useRouter();
  const { data, totalCount, locked, loading, error } = useMatches();
  const { t } = useT();

  if (loading) {
    return (
      <View className="mt-4 gap-y-2">
        <Text className="text-[13px] font-medium text-muted uppercase tracking-wider">
          {t('matching.recommendedForYou', 'Recommended for you')}
        </Text>
        <MatchesSkeleton rows={2} />
      </View>
    );
  }

  if (error || (totalCount === 0 && !locked)) {
    return null;
  }

  // Free users: show count + PremiumLock
  if (locked) {
    return (
      <View className="mt-4 gap-y-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-[13px] font-medium text-muted uppercase tracking-wider">
            {t('matching.recommendedForYou', 'Recommended for you')}
          </Text>
        </View>
        <MatchesLocked count={totalCount} />
      </View>
    );
  }

  const top3 = data.slice(0, 3);
  if (top3.length === 0) return null;

  return (
    <View className="mt-4 gap-y-2">
      <View className="flex-row items-center justify-between mb-1">
        <Text className="text-[13px] font-medium text-muted uppercase tracking-wider">
          {t('matching.recommendedForYou', 'Recommended for you')}
        </Text>
        <Pressable
          onPress={() => router.push('/matches' as any)}
          accessibilityRole="button"
          accessibilityLabel={t('matching.seeAll', 'See all matches')}
          hitSlop={8}
        >
          <Text className="text-xs text-primary font-medium">
            {t('matching.seeAll', 'See all')}
          </Text>
        </Pressable>
      </View>

      <View className="divide-y divide-border/20">
        {top3.map((item) => {
          const id = item.kind === 'person' ? item.did : item.id;
          const title = item.kind === 'person' ? item.name : item.title;
          const topReason = item.reasons[0]
            ? t(item.reasons[0].key, item.reasons[0].key, item.reasons[0].args)
            : '';

          return (
            <Pressable
              key={id}
              onPress={() => router.push('/matches' as any)}
              className="flex-row items-center py-2.5 active:opacity-75"
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${topReason}`}
            >
              <View className="mr-3">
                {item.kind === 'person' ? (
                  <Avatar name={title} size="sm" />
                ) : (
                  <View className="w-8 h-8 rounded-full bg-surface border border-border items-center justify-center">
                    <ModelTag
                      model={item.kind === 'campaign' ? (item.model ?? 'reward') : 'reward'}
                      size="sm"
                    />
                  </View>
                )}
              </View>

              <View className="flex-1 mr-3">
                <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                  {title}
                </Text>
                {topReason ? (
                  <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
                    {topReason}
                  </Text>
                ) : null}
              </View>

              <ScorePill score={item.score} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
