import React from 'react';
import { Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
}

export function Chip({ label, selected = false, onPress, onRemove }: ChipProps): React.JSX.Element {
  const className = [
    'flex-row items-center rounded-badge px-3 py-1.5 mr-2 mb-2',
    selected ? 'bg-primary/20 border border-primary' : 'bg-surface border border-border',
  ].join(' ');

  const content = (
    <>
      <Text
        className={[
          'text-caption font-medium',
          selected ? 'text-primary' : 'text-muted',
        ].join(' ')}
      >
        {label}
      </Text>
      {onRemove && (
        <Pressable
          onPress={onRemove}
          accessibilityLabel={`Remove ${label}`}
          hitSlop={8}
          className="ml-1.5"
        >
          <Text className="text-caption text-muted">×</Text>
        </Pressable>
      )}
    </>
  );

  // A chip that only displays a value is not a button. Keeping it as a
  // Pressable with an empty handler made it look interactive but do nothing.
  if (!onPress && !onRemove) {
    return <View className={className}>{content}</View>;
  }

  return (
    <Pressable
      onPress={() => {
        if (onPress) {
          void Haptics.selectionAsync();
          onPress();
        }
      }}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      className={className}
    >
      {content}
    </Pressable>
  );
}
