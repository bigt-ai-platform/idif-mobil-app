/**
 * components/features/dev/StateGallery.tsx
 * Dev-only gallery rendering shared application states side-by-side:
 * Loading skeletons, Empty states, Error with Retry, Pending/Confirmed/Rejected badges,
 * Rejection reason mappings, and Premium locks.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ChainStatusBadge } from '@/components/ui/ChainStatusBadge';
import { PremiumLock } from '@/components/features/billing/PremiumLock';
import { MatchesSkeleton } from '@/components/features/matching/MatchesSkeleton';
import { REJECT_REASONS } from '@/utils/rejectReasons';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';

export function StateGallery(): React.JSX.Element {
  const { t } = useT();
  const [retryCount, setRetryCount] = useState(0);

  return (
    <ScrollView className="flex-1 bg-background px-4 py-6" contentContainerStyle={{ gap: 28, paddingBottom: 60 }}>
      {/* 1. Loading Skeletons */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          1. Loading States (Skeletons)
        </Text>
        <Text className="text-xs text-muted mb-1">
          Matches Skeleton:
        </Text>
        <View className="p-3 bg-surface rounded-2xl border border-border/40">
          <MatchesSkeleton count={2} />
        </View>

        <Text className="text-xs text-muted mb-1 mt-2">
          Card Shimmer Skeleton:
        </Text>
        <SkeletonCard />
      </View>

      {/* 2. Empty States */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          2. Empty States (Single sentence + One action)
        </Text>
        <View className="bg-surface rounded-2xl border border-border/40">
          <EmptyState
            title={t('emptyState.title', 'No projects registered')}
            description={t('emptyState.desc', 'Timestamp your first proof of concept on the immutable ledger.')}
            actionLabel={t('emptyState.action', 'Publish Idea')}
            onAction={() => {}}
          />
        </View>
      </View>

      {/* 3. Error with Retry */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          3. Error with Retry (Attempts: {retryCount})
        </Text>
        <View className="p-5 rounded-2xl bg-surface border border-red-500/30 items-center">
          <Text className="text-sm font-semibold text-text text-center mb-1">
            Failed to connect to local ledger node
          </Text>
          <Text className="text-xs text-muted text-center mb-4">
            Network handshake timed out after 1200ms. Ledger replication paused.
          </Text>
          <Button
            label="Retry Connection"
            onPress={() => setRetryCount((c) => c + 1)}
            variant="outline"
          />
        </View>
      </View>

      {/* 4. Ledger Status Markers */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          4. Chain Transaction Statuses
        </Text>
        <View className="flex-row items-center gap-3 p-4 bg-surface rounded-2xl border border-border/40 flex-wrap">
          <View className="items-center gap-y-1">
            <ChainStatusBadge status="pending" />
            <Text className="text-[10px] text-muted font-mono">pending</Text>
          </View>
          <View className="items-center gap-y-1">
            <ChainStatusBadge status="confirmed" />
            <Text className="text-[10px] text-muted font-mono">confirmed</Text>
          </View>
          <View className="items-center gap-y-1">
            <ChainStatusBadge status="rejected" />
            <Text className="text-[10px] text-muted font-mono">rejected</Text>
          </View>
        </View>
      </View>

      {/* 5. Plain Language Rejection Reasons */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          5. Rejection Reason Mapping (utils/rejectReasons.ts)
        </Text>
        <View className="rounded-2xl bg-surface border border-border/40 divide-y divide-border/20 overflow-hidden">
          {Object.values(REJECT_REASONS).slice(0, 5).map((r) => (
            <View key={r.code} className="p-3">
              <Text className="text-xs font-semibold text-red-400 capitalize">
                {t(r.titleKey, r.code.replace(/_/g, ' '))}
              </Text>
              <Text className="text-xs text-muted mt-0.5">
                {t(r.descKey, 'Rejection explanation in localized format.')}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 6. Entitlement / Premium Locks */}
      <View className="gap-y-3">
        <Text className="text-xs uppercase tracking-wider text-muted font-bold">
          6. Entitlement Locked State
        </Text>
        <PremiumLock featureName="Premium Matching & Investor Discovery" requiredTier="Creator" />
      </View>
    </ScrollView>
  );
}
