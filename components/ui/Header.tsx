import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/theme';

export interface HeaderProps {
  title: string;
  /** If true, shows back arrow. Defaults to true when not at root. */
  showBack?: boolean;
  /** Custom back handler — defaults to router.back() */
  onBack?: () => void;
  /** Legacy alias for onBack */
  onLeftPress?: () => void;
  /** Legacy icon prop */
  leftIcon?: string;
  /** Element rendered on the right side */
  rightElement?: React.ReactNode;
  /** Alias for rightElement */
  rightAction?: React.ReactNode;
}

export function Header({
  title,
  showBack = true,
  onBack,
  onLeftPress,
  leftIcon,
  rightElement,
  rightAction,
}: HeaderProps): React.JSX.Element {
  const router = useRouter();

  function handleBack() {
    void Haptics.selectionAsync();
    if (onBack) {
      onBack();
    } else if (onLeftPress) {
      onLeftPress();
    } else {
      router.back();
    }
  }

  return (
    <View
      className="flex-row items-center justify-between h-14 px-4"
      accessibilityRole="header"
    >
      {/* Left: back button or spacer */}
      {showBack ? (
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          className="w-10 h-10 items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={Colors.text} />
        </Pressable>
      ) : (
        <View className="w-10" />
      )}

      {/* Centre: title */}
      <Text
        className="text-body font-semibold text-text"
        numberOfLines={1}
        style={{ flex: 1, textAlign: 'center' }}
      >
        {title}
      </Text>

      {/* Right: custom element or spacer */}
      <View className="min-w-10 items-end">{rightElement ?? rightAction ?? null}</View>
    </View>
  );
}
