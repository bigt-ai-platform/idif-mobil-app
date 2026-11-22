import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/theme';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
}

export function ListRow({
  title,
  subtitle,
  leftElement,
  rightElement,
  onPress,
  showChevron = false,
}: ListRowProps): React.JSX.Element {
  const inner = (
    <View className="flex-row items-center py-3 min-h-[56px]">
      {leftElement && <View className="mr-3">{leftElement}</View>}
      <View className="flex-1 justify-center">
        <Text className="text-body font-medium text-text" numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text className="text-caption text-muted mt-0.5" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {(rightElement || showChevron) && (
        <View className="flex-row items-center ml-3">
          {rightElement}
          {showChevron && (
            <ChevronRight size={20} color={Colors.muted} className="ml-2" />
          )}
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={subtitle}
        className="active:opacity-70"
      >
        {inner}
      </Pressable>
    );
  }

  return inner;
}
