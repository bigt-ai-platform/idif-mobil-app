import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { CheckCircle2, Clock, CircleAlert } from 'lucide-react-native';
import { RoleBadge } from './RoleBadge';
import { ChainStatusBadge } from './ChainStatusBadge';
import type { TaskStatus, ChainStatus } from '@/types/records';

export interface TaskRowProps {
  title: string;
  description?: string;
  status: TaskStatus;
  assigneeDid?: string;
  assigneeName?: string;
  due?: string;
  chainStatus?: ChainStatus;
  onPress?: () => void;
  onToggleStatus?: () => void;
}

export function TaskRow({
  title,
  description,
  status,
  assigneeDid,
  assigneeName,
  due,
  chainStatus,
  onPress,
  onToggleStatus,
}: TaskRowProps): React.JSX.Element {
  const shortAssignee = assigneeName ?? (assigneeDid ? `${assigneeDid.slice(0, 10)}...` : undefined);

  return (
    <Pressable
      onPress={onPress}
      className="p-3.5 rounded-card bg-surface-variant/40 mb-2.5 border border-border/40 active:opacity-75"
    >
      <View className="flex-row items-start justify-between gap-2">
        <Pressable onPress={onToggleStatus} className="pt-0.5" hitSlop={6}>
          {status === 'done' ? (
            <CheckCircle2 size={18} color="#61DE97" />
          ) : status === 'in-progress' ? (
            <Clock size={18} color="#FFBB39" />
          ) : (
            <CircleAlert size={18} color="#9D8F7A" />
          )}
        </Pressable>

        <View className="flex-1">
          <Text
            className={`text-sm font-semibold ${
              status === 'done' ? 'text-muted line-through' : 'text-text'
            }`}
          >
            {title}
          </Text>
          {description ? (
            <Text className="text-caption text-muted mt-1 leading-4" numberOfLines={2}>
              {description}
            </Text>
          ) : null}

          <View className="flex-row items-center gap-3 mt-2 flex-wrap">
            {shortAssignee && (
              <Text className="text-[11px] text-muted font-mono">
                👤 {shortAssignee}
              </Text>
            )}
            {due && (
              <Text className="text-[11px] text-muted font-mono">
                📅 {new Date(due).toLocaleDateString()}
              </Text>
            )}
            {chainStatus && <ChainStatusBadge status={chainStatus} />}
          </View>
        </View>

        <RoleBadge role={status === 'done' ? 'Done' : status === 'in-progress' ? 'In Progress' : 'Open'} size="sm" />
      </View>
    </Pressable>
  );
}
