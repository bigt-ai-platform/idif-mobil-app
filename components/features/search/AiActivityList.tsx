/**
 * components/features/search/AiActivityList.tsx
 * Read-only list of AI tool proposals, approvals, and discards (last 50).
 * Displayed in Settings under Privacy.
 */

import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useAiActivityStore, type AiActivityOutcome } from '@/store/aiActivityStore';
import { useT } from '@/hooks/useT';

function OutcomeBadge({ outcome }: { outcome: AiActivityOutcome }): React.JSX.Element {
  const { t } = useT();

  const styles: Record<AiActivityOutcome, { bg: string; text: string; border: string }> = {
    proposed: {
      bg: 'bg-amber-500/10',
      text: 'text-primary',
      border: 'border-amber-500/30',
    },
    approved: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
    },
    discarded: {
      bg: 'bg-surface/50',
      text: 'text-muted',
      border: 'border-border/40',
    },
  };

  const current = styles[outcome] ?? styles.proposed;

  return (
    <View className={`px-2 py-0.5 rounded-full border ${current.bg} ${current.border}`}>
      <Text className={`text-[10px] font-semibold capitalize ${current.text}`}>
        {t(`aiTools.${outcome}`, outcome)}
      </Text>
    </View>
  );
}

export function AiActivityList(): React.JSX.Element {
  const { t } = useT();
  const entries = useAiActivityStore((s) => s.entries);
  const clearActivity = useAiActivityStore((s) => s.clearActivity);

  return (
    <View className="gap-y-3">
      {/* Header bar */}
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold text-muted uppercase tracking-wider">
          {t('aiTools.aiActivity', 'AI activity')}
        </Text>
        {entries.length > 0 && (
          <Pressable
            onPress={clearActivity}
            accessibilityRole="button"
            accessibilityLabel={t('aiTools.clear', 'Clear')}
            hitSlop={8}
          >
            <Text className="text-xs text-primary font-medium">
              {t('aiTools.clear', 'Clear')}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Empty state */}
      {entries.length === 0 ? (
        <View className="p-4 rounded-xl bg-surface/50 border border-border/40 items-center justify-center">
          <Text className="text-xs text-muted text-center">
            {t('aiTools.noActivity', 'No AI activity recorded yet.')}
          </Text>
        </View>
      ) : (
        <View className="rounded-xl bg-surface border border-border/40 divide-y divide-border/20 overflow-hidden">
          {entries.map((entry) => {
            const dateStr = new Date(entry.ts).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <View key={entry.id} className="p-3">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                    {entry.toolLabel}
                  </Text>
                  <OutcomeBadge outcome={entry.outcome} />
                </View>

                {entry.reason ? (
                  <Text className="text-xs text-muted leading-4 mb-1">
                    {entry.reason}
                  </Text>
                ) : null}

                <Text className="text-[10px] text-muted/70 font-mono">
                  {dateStr}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
