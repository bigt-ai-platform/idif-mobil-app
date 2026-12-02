import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { NotificationItem } from '@/domain/projectors';
import { useRouter } from 'expo-router';
import { InlineInviteActions } from './InlineInviteActions';
import { X } from 'lucide-react-native';

interface NotificationRowProps {
  item: NotificationItem;
  isUnread: boolean;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
  last?: boolean;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  try {
    const diffMs = Date.now() - Date.parse(iso);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d`;
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function NotificationRow({
  item,
  isUnread,
  onMarkRead,
  onDismiss,
  last,
}: NotificationRowProps) {
  const router = useRouter();

  function handlePress() {
    onMarkRead(item.id);
    if (item.targetRoute) {
      router.push(item.targetRoute as any);
    } else if (item.campaignId) {
      router.push(`/funding/campaign/${item.campaignId}` as any);
    } else if (item.type === 'license') {
      router.push('/ip/licenses');
    } else if (item.type === 'transfer' || item.type === 'invitation') {
      router.push('/(tabs)/projects');
    }
  }

  const isInvite = item.type === 'invitation';

  return (
    <Pressable
      onPress={handlePress}
      className={`py-3.5 px-4 flex-row items-start justify-between active:bg-surface/50 ${
        !last ? 'border-b border-border/30' : ''
      }`}
    >
      <View className="flex-row items-start flex-1 mr-3">
        {/* Unread indicator */}
        <View className="w-3 items-center pt-1.5 mr-2">
          {isUnread && (
            <View className="w-2 h-2 rounded-full bg-amber" />
          )}
        </View>

        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-0.5">
            <Text
              className={`text-sm ${
                isUnread ? 'font-semibold text-text' : 'font-normal text-text/80'
              }`}
              numberOfLines={1}
            >
              {item.title}
            </Text>
          </View>

          {item.body ? (
            <Text className="text-xs text-muted" numberOfLines={1}>
              {item.body}
            </Text>
          ) : null}

          {isInvite && (
            <InlineInviteActions
              notificationId={item.id}
              groupId={item.groupId}
              role={item.inviteRole}
              onHandled={() => onMarkRead(item.id)}
            />
          )}
        </View>
      </View>

      <View className="items-end gap-y-1">
        <Text className="text-[11px] text-muted">{formatRelativeTime(item.ts)}</Text>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onDismiss(item.id);
          }}
          hitSlop={8}
          className="p-1 opacity-40 active:opacity-100"
        >
          <X size={13} color="#A39B8F" />
        </Pressable>
      </View>
    </Pressable>
  );
}
