/**
 * components/features/safety/ModerationQueueDev.tsx
 * Dev tool component listing all submitted reports with Approve and Remove controls.
 */

import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { Shield, Check, Trash2 } from 'lucide-react-native';
import { useT } from '@/hooks/useT';
import { useModerationStore, type ModerationRecord } from '@/store/moderationStore';

export function ModerationQueueDev() {
  const { t } = useT();
  const { records, setStatus } = useModerationStore();

  const getStatusBadge = (status: ModerationRecord['status']) => {
    switch (status) {
      case 'approved':
        return { label: t('moderation.statusApproved', 'Approved'), color: 'text-emerald-400 bg-emerald-500/10' };
      case 'removed':
        return { label: t('moderation.statusRemoved', 'Removed'), color: 'text-red-400 bg-red-500/10' };
      default:
        return { label: t('moderation.statusSubmitted', 'Submitted'), color: 'text-amber-400 bg-amber-500/10' };
    }
  };

  if (records.length === 0) {
    return (
      <View className="py-16 items-center justify-center px-6">
        <View className="w-14 h-14 rounded-full bg-stone-900 border border-stone-800 items-center justify-center mb-4">
          <Shield size={24} color="#A8A29E" />
        </View>
        <Text className="text-stone-400 text-sm">
          {t('moderation.noItems', 'No reports.')}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={[...records].reverse()}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => {
        const badge = getStatusBadge(item.status);
        return (
          <View className="p-4 mb-3 rounded-2xl bg-stone-900 border border-stone-800">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-white text-sm font-semibold capitalize">
                {item.targetType}: {item.targetId.slice(0, 16)}
              </Text>
              <View className={`px-2 py-0.5 rounded-full ${badge.color}`}>
                <Text className={`text-xs font-medium ${badge.color.split(' ')[0]}`}>
                  {badge.label}
                </Text>
              </View>
            </View>

            <Text className="text-amber-400/90 text-xs mb-1 font-medium">
              Reason: {item.reason}
            </Text>

            {item.details ? (
              <Text className="text-stone-300 text-xs mb-3 leading-4">
                {item.details}
              </Text>
            ) : null}

            <View className="flex-row gap-2 mt-2 pt-2 border-t border-stone-800">
              <TouchableOpacity
                onPress={() => setStatus(item.id, 'approved')}
                className="flex-1 flex-row items-center justify-center gap-1.5 py-2 rounded-xl bg-stone-800"
                accessibilityRole="button"
              >
                <Check size={14} color="#10B981" />
                <Text className="text-stone-200 text-xs font-semibold">
                  {t('moderation.approve', 'Approve')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setStatus(item.id, 'removed')}
                className="flex-1 flex-row items-center justify-center gap-1.5 py-2 rounded-xl bg-red-950/40 border border-red-800/30"
                accessibilityRole="button"
              >
                <Trash2 size={14} color="#EF4444" />
                <Text className="text-red-400 text-xs font-semibold">
                  {t('moderation.remove', 'Remove')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      }}
    />
  );
}
