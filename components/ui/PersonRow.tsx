import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Avatar } from './Avatar';
import { RoleBadge } from './RoleBadge';
import { ChainStatusBadge } from './ChainStatusBadge';
import type { ChainStatus, TeamRole, PersonRole } from '@/types/records';

export interface PersonRowProps {
  did: string;
  name?: string;
  handle?: string;
  avatarUrl?: string;
  role?: TeamRole | PersonRole | string;
  hours?: number;
  status?: ChainStatus;
  subtext?: string;
  onPress?: () => void;
  rightAction?: React.ReactNode;
}

export function PersonRow({
  did,
  name,
  handle,
  avatarUrl,
  role,
  hours,
  status,
  subtext,
  onPress,
  rightAction,
}: PersonRowProps): React.JSX.Element {
  const shortDid = `${did.slice(0, 10)}...${did.slice(-6)}`;
  const displayName = name || handle || shortDid;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="flex-row items-center justify-between p-3 rounded-card bg-surface-variant/40 mb-2 border border-border/40 active:opacity-75"
    >
      <View className="flex-row items-center flex-1 gap-3">
        <Avatar name={displayName} uri={avatarUrl} size="md" />
        <View className="flex-1">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Text className="text-body font-semibold text-text" numberOfLines={1}>
              {displayName}
            </Text>
            {role && <RoleBadge role={role} size="sm" />}
          </View>
          <Text className="text-caption text-muted font-mono mt-0.5" numberOfLines={1}>
            {subtext ?? shortDid}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2 shrink-0">
        {hours !== undefined && (
          <Text className="text-caption font-medium text-primary">
            {hours.toFixed(1)}h
          </Text>
        )}
        {status && <ChainStatusBadge status={status} />}
        {rightAction}
      </View>
    </Pressable>
  );
}
