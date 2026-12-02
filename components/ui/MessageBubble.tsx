import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';

export interface MessageBubbleProps {
  senderDid: string;
  senderName?: string;
  senderRole?: string;
  message: string;
  timestamp: string;
  isSelf?: boolean;
  isAttested?: boolean;
}

export function MessageBubble({
  senderDid,
  senderName,
  senderRole,
  message,
  timestamp,
  isSelf = false,
  isAttested = true,
}: MessageBubbleProps): React.JSX.Element {
  const shortDid = `${senderDid.slice(0, 8)}...`;
  const name = senderName ?? shortDid;

  return (
    <View className={`mb-3 max-w-[85%] ${isSelf ? 'self-end' : 'self-start'}`}>
      <View className="flex-row items-center gap-1.5 mb-1 px-1">
        <Text className="text-caption font-semibold text-text">{name}</Text>
        {senderRole ? (
          <Text className="text-[10px] text-primary bg-surface px-1.5 py-0.5 rounded font-medium">
            {senderRole}
          </Text>
        ) : null}
        <Text className="text-[10px] text-muted ml-auto">
          {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>

      <View
        className={`p-3 rounded-card border ${
          isSelf
            ? 'bg-primary/10 border-primary/30 rounded-tr-none'
            : 'bg-surface border-border/70 rounded-tl-none'
        }`}
      >
        <Text className="text-sm leading-5 text-text">{message}</Text>
        {isAttested && (
          <View className="flex-row items-center gap-1 mt-1.5 pt-1 border-t border-border/20 self-end">
            <ShieldCheck size={12} color="#3DBE7A" />
            <Text className="text-[10px] font-mono text-success"><T k="auto.29069864f9">{"Zero-Log Signed"}</T></Text>
          </View>
        )}
      </View>
    </View>
  );
}
