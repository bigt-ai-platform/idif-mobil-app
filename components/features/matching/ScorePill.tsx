/**
 * components/features/matching/ScorePill.tsx
 * Displays a match percentage as plain text ("86% match").
 */

import React from 'react';
import { View, Text } from 'react-native';

interface ScorePillProps {
  score: number; // 0-1
}

export function ScorePill({ score }: ScorePillProps) {
  const pct = Math.round(score * 100);
  const color =
    pct >= 80 ? 'text-emerald-400' : pct >= 60 ? 'text-primary' : 'text-muted';

  return (
    <View className="items-end shrink-0">
      <Text className={`text-xs font-semibold ${color}`}>{pct}% match</Text>
      <View
        className="mt-1 h-0.5 rounded-full"
        style={{
          width: 32,
          backgroundColor:
            pct >= 80 ? '#4ade80' : pct >= 60 ? '#FFBB39' : '#9D8F7A',
          opacity: 0.5,
        }}
      />
    </View>
  );
}
