/**
 * components/features/matching/MatchesLocked.tsx
 * Free users see the match count + PremiumLock. No fake blurred rows.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { PremiumLock } from '@/components/features/billing/PremiumLock';
import { useT } from '@/hooks/useT';

interface MatchesLockedProps {
  totalCount?: number;
  count?: number;
}

export function MatchesLocked({ totalCount, count }: MatchesLockedProps) {
  const { t } = useT();
  const displayCount = count ?? totalCount ?? 0;

  return (
    <View>
      {displayCount > 0 && (
        <Text className="text-xs text-muted text-center py-2">
          {t('matching.lockedCountMsg', '{{count}} matches found', { count: displayCount })}
        </Text>
      )}
      <PremiumLock
        featureName={t('matching.featureName', 'Matching')}
        requiredTier="Creator"
      />
    </View>
  );
}
