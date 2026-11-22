/**
 * components/features/matching/MatchesSkeleton.tsx
 * Skeleton rows matching the shape of MatchCard.
 */

import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/components/ui/Skeleton';

function SkeletonRow() {
  return (
    <View className="flex-row items-start py-3 border-b border-border/30">
      <Skeleton width={36} height={36} radius={18} style={{ marginRight: 12, marginTop: 2 }} />
      <View className="flex-1 gap-y-2">
        <Skeleton height={13} width="55%" radius={6} />
        <Skeleton height={11} width="75%" radius={6} />
        <Skeleton height={10} width="45%" radius={6} />
      </View>
      <View className="items-end gap-y-2 ml-2">
        <Skeleton height={12} width={56} radius={6} />
        <Skeleton height={8} width={32} radius={4} />
      </View>
    </View>
  );
}

interface MatchesSkeletonProps {
  count?: number;
  rows?: number;
}

export function MatchesSkeleton({ count, rows = 4 }: MatchesSkeletonProps) {
  const displayRows = count ?? rows;
  return (
    <View>
      {Array.from({ length: displayRows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </View>
  );
}
