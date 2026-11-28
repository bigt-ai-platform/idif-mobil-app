/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutable. */
import React from 'react';
import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  className?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-pressed',
  secondary: 'bg-surface border border-border',
  ghost: 'bg-transparent',
  danger: 'bg-danger',
  outline: 'bg-transparent border border-border',
};

const textClasses: Record<ButtonVariant, string> = {
  primary: 'text-on-primary font-semibold',
  secondary: 'text-text font-semibold',
  ghost: 'text-primary font-semibold',
  danger: 'text-white font-semibold',
  outline: 'text-text font-semibold',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 rounded-btn',
  md: 'h-12 px-6 rounded-btn',
  lg: 'h-14 px-8 rounded-btn',
};

const textSizeClasses: Record<ButtonSize, string> = {
  sm: 'text-caption',
  md: 'text-label',
  lg: 'text-body',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  testID,
  className,
}: ButtonProps): React.JSX.Element {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePressIn() {
    scale.value = withSpring(0.96, { damping: 20 });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handlePressOut() {
    scale.value = withSpring(1, { damping: 20 });
  }

  const isDisabled = disabled || loading;

  return (
    <AnimatedPressable
      style={animatedStyle}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      className={[
        'flex-row items-center justify-center',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : 'self-start',
        isDisabled ? 'opacity-50' : 'opacity-100',
        className ?? '',
      ].join(' ')}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? '#14110C' : '#E0A01B'}
        />
      ) : (
        <Text
          className={[
            textClasses[variant],
            textSizeClasses[size],
          ].join(' ')}
        >
          {label}
        </Text>
      )}
    </AnimatedPressable>
  );
}
