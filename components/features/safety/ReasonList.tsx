/**
 * components/features/safety/ReasonList.tsx
 * Single-select radio-style list of report reasons.
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { CheckCircle2, Circle } from 'lucide-react-native';
import { useT } from '@/hooks/useT';
import type { ReportReason } from '@/store/moderationStore';

interface ReasonOption {
  key: ReportReason;
  labelKey: string;
  defaultLabel: string;
}

const REASONS: ReasonOption[] = [
  { key: 'spam', labelKey: 'report.spam', defaultLabel: 'Spam or scam' },
  { key: 'harassment', labelKey: 'report.harassment', defaultLabel: 'Harassment or hate' },
  { key: 'illegal', labelKey: 'report.illegal', defaultLabel: 'Illegal content' },
  { key: 'stolen', labelKey: 'report.stolen', defaultLabel: 'Stolen or copied idea' },
  { key: 'impersonation', labelKey: 'report.impersonation', defaultLabel: 'Impersonation' },
  { key: 'other', labelKey: 'report.other', defaultLabel: 'Something else' },
];

interface ReasonListProps {
  selected: ReportReason;
  onSelect: (reason: ReportReason) => void;
}

export function ReasonList({ selected, onSelect }: ReasonListProps) {
  const { t } = useT();

  return (
    <View className="gap-2 my-3">
      {REASONS.map((r) => {
        const isSelected = selected === r.key;
        return (
          <TouchableOpacity
            key={r.key}
            onPress={() => onSelect(r.key)}
            className={`flex-row items-center justify-between p-3.5 rounded-xl border ${
              isSelected
                ? 'bg-amber-500/10 border-amber-500/40'
                : 'bg-stone-900 border-stone-800'
            }`}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
          >
            <Text
              className={`text-sm ${
                isSelected ? 'text-amber-400 font-semibold' : 'text-stone-200'
              }`}
            >
              {t(r.labelKey, r.defaultLabel)}
            </Text>
            {isSelected ? (
              <CheckCircle2 size={18} color="#FFBB39" />
            ) : (
              <Circle size={18} color="#6B6359" />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
