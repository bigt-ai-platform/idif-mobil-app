import React from 'react';
import { View, Text } from 'react-native';

type StatusBadgeVariant = 'published' | 'draft' | 'pending' | 'failed' | 'protected';

const CONFIG: Record<StatusBadgeVariant, { dot: string; text: string; label: string }> = {
  published: { dot: '#61DE97', text: '#61DE97', label: 'Published' },
  protected:  { dot: '#7EFBB0', text: '#7EFBB0', label: 'Protected' },
  pending:    { dot: '#FFBB39', text: '#FFBB39', label: 'Pending' },
  draft:      { dot: '#9D8F7A', text: '#9D8F7A', label: 'Draft' },
  failed:     { dot: '#FFB4AB', text: '#FFB4AB', label: 'Failed' },
};

export interface StatusBadgeProps {
  status: StatusBadgeVariant;
  /** Optional override label */
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps): React.JSX.Element {
  const { dot, text, label: defaultLabel } = CONFIG[status] ?? CONFIG.draft;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: 'rgba(255,255,255,0.06)',
      }}
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label ?? defaultLabel}`}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} />
      <Text
        style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: text }}
      >
        {label ?? defaultLabel}
      </Text>
    </View>
  );
}
