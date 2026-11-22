import React from 'react';
import { View, Text } from 'react-native';
import type { NotificationItem } from '@/domain/projectors';
import { NotificationRow } from './NotificationRow';

interface NotificationGroupProps {
  title: string;
  items: NotificationItem[];
  readIds: string[];
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function NotificationGroup({
  title,
  items,
  readIds,
  onMarkRead,
  onDismiss,
}: NotificationGroupProps) {
  if (items.length === 0) return null;

  return (
    <View className="mb-6">
      <Text className="text-[13px] text-muted font-medium mb-2 px-4 uppercase tracking-wider">
        {title}
      </Text>
      <View className="bg-surface/50 border border-border/40 rounded-2xl divide-y divide-border/20 overflow-hidden">
        {items.map((item, idx) => (
          <NotificationRow
            key={item.id}
            item={item}
            isUnread={!readIds.includes(item.id)}
            onMarkRead={onMarkRead}
            onDismiss={onDismiss}
            last={idx === items.length - 1}
          />
        ))}
      </View>
    </View>
  );
}
