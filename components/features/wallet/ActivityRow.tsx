import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { WalletActivity } from '@/domain/projectors';
import { useToast } from '@/hooks/useToast';

interface ActivityRowProps {
  item: WalletActivity;
  last?: boolean;
}

export function ActivityRow({ item, last }: ActivityRowProps) {
  const toast = useToast();

  const formattedDate = item.date
    ? new Date(item.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const isPositive = item.sign === '+';

  function handlePress() {
    toast.show(`Transaction: ${item.label} (${item.id})`, 'info');
  }

  return (
    <Pressable
      onPress={handlePress}
      className={`py-3.5 px-4 flex-row items-center justify-between active:bg-surface-variant/40 ${
        !last ? 'border-b border-border/25' : ''
      }`}
    >
      <View className="flex-1 mr-3">
        <Text className="text-sm font-semibold text-text" numberOfLines={1}>
          {item.label}
        </Text>
        <View className="flex-row items-center gap-2 mt-1">
          <Text className="text-xs text-muted">{formattedDate}</Text>
          {item.verified !== null && (
            <View className="flex-row items-center">
              <View
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  item.verified ? 'bg-emerald-400' : 'bg-primary'
                }`}
              />
              <Text
                className={`text-[11px] font-medium ${
                  item.verified ? 'text-emerald-400' : 'text-primary'
                }`}
              >
                {item.verified ? 'Verified' : 'Pending'}
              </Text>
            </View>
          )}
        </View>
      </View>

      <Text
        className={`text-sm font-semibold tracking-tight ${
          isPositive ? 'text-emerald-400' : 'text-text'
        }`}
      >
        {item.sign}
        {item.amount.toLocaleString()} {item.token}
      </Text>
    </Pressable>
  );
}
