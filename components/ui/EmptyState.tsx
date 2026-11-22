import React from 'react';
import { View, Text } from 'react-native';
import { Button } from './Button';
import { CloudUpload } from 'lucide-react-native';
import { Colors } from '@/constants/theme';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: any;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps): React.JSX.Element {
  return (
    <View
      className="flex-1 items-center justify-center px-8 py-16"
      accessibilityRole="text"
    >
      <View className="w-16 h-16 rounded-card bg-surface border border-border items-center justify-center mb-6">
        <CloudUpload size={32} color={Colors.muted} />
      </View>
      <Text className="text-heading font-semibold text-text text-center mb-2">
        {title}
      </Text>
      <Text className="text-label text-muted text-center mb-8">
        {description}
      </Text>
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} />
      )}
    </View>
  );
}
