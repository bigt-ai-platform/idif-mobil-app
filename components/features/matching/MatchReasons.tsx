/**
 * components/features/matching/MatchReasons.tsx
 * Shows up to maxReasons human-readable reason lines under a MatchCard.
 */

import React from 'react';
import { View, Text } from 'react-native';
import type { MatchReason } from '@/utils/matching';
import { useT } from '@/hooks/useT';

interface MatchReasonsProps {
  reasons: MatchReason[];
  maxReasons?: number;
}

const REASON_DEFAULTS: Record<string, string> = {
  'matching.reasonSkills':          'Matches {{count}} of {{total}} skills',
  'matching.reasonInterests':       'Works in {{area}}',
  'matching.reasonActiveThisWeek':  'Active this week',
  'matching.reasonCampaignInterests': 'Fits your interest in {{area}}',
  'matching.reasonEndingSoon':      'Ending in {{days}} days',
  'matching.reasonProjectSkills':   'Needs {{count}} of your skills',
  'matching.reasonOpenProject':     'Open project looking for collaborators',
};

export function MatchReasons({ reasons, maxReasons = 2 }: MatchReasonsProps) {
  const { t } = useT();
  const shown = reasons.slice(0, maxReasons);

  if (!shown.length) return null;

  return (
    <View className="mt-1 gap-y-0.5">
      {shown.map((r, i) => (
        <Text
          key={`${r.key}-${i}`}
          className="text-xs text-muted"
          numberOfLines={1}
        >
          {t(r.key, REASON_DEFAULTS[r.key] ?? r.key, r.args)}
        </Text>
      ))}
    </View>
  );
}
