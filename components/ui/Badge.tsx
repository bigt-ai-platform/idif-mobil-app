import React from 'react';
import { Text, View } from 'react-native';

type BadgeVariant = 'success' | 'pending' | 'danger' | 'default' | 'primary';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const variantClasses: Record<BadgeVariant, { bg: string; text: string }> = {
  success: { bg: 'bg-success/20', text: 'text-success' },
  pending: { bg: 'bg-pending/20', text: 'text-pending' },
  danger: { bg: 'bg-danger/20', text: 'text-danger' },
  primary: { bg: 'bg-primary/20', text: 'text-primary' },
  default: { bg: 'bg-border', text: 'text-muted' },
};

const sizeClasses = {
  sm: { container: 'px-2 py-0.5', text: 'text-caption' },
  md: { container: 'px-3 py-1', text: 'text-label' },
};

export function Badge({
  label,
  variant = 'default',
  size = 'sm',
}: BadgeProps): React.JSX.Element {
  const { bg, text } = variantClasses[variant];
  const { container, text: textSize } = sizeClasses[size];

  return (
    <View
      className={[
        'rounded-badge self-start flex-row items-center',
        bg,
        container,
      ].join(' ')}
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <Text className={[textSize, text, 'font-medium'].join(' ')}>{label}</Text>
    </View>
  );
}
