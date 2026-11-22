import React from 'react';
import { View, Text, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
];

export interface PinPadProps {
  /** Current pin value (max 6 digits) */
  value: string;
  onChange: (pin: string) => void;
  loading?: boolean;
  error?: string | null;
}

function PinDot({ filled }: { filled: boolean }): React.JSX.Element {
  return (
    <View
      className={[
        'w-3.5 h-3.5 rounded-badge',
        filled ? 'bg-primary' : 'bg-border',
      ].join(' ')}
      accessibilityRole="image"
      accessibilityLabel={filled ? 'filled' : 'empty'}
    />
  );
}

export function PinPad({
  value,
  onChange,
  loading = false,
  error,
}: PinPadProps): React.JSX.Element {
  const shakeX = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  React.useEffect(() => {
    if (error) {
      // Shake the dots on error
      shakeX.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    }
  }, [error]);

  function handlePress(key: string) {
    if (loading) return;
    if (key === '⌫') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(value.slice(0, -1));
    } else if (key !== '' && value.length < 6) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(value + key);
    }
  }

  return (
    <View className="items-center gap-y-6">
      {/* PIN dots */}
      <Animated.View style={shakeStyle} className="flex-row gap-x-4">
        {Array.from({ length: 6 }, (_, i) => (
          <PinDot key={i} filled={i < value.length} />
        ))}
      </Animated.View>

      {error ? (
        <Text className="text-caption text-danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      {/* Keypad grid */}
      <View className="gap-y-3">
        {KEYS.map((row, rowIdx) => (
          <View key={rowIdx} className="flex-row gap-x-6 justify-center">
            {row.map((key, colIdx) => {
              const isEmpty = key === '';
              return (
                <Pressable
                  key={colIdx}
                  onPress={() => handlePress(key)}
                  disabled={loading || isEmpty}
                  accessibilityRole="button"
                  accessibilityLabel={key === '⌫' ? 'Delete' : key}
                  className={[
                    'w-20 h-16 rounded-card items-center justify-center',
                    isEmpty ? 'opacity-0' : 'bg-surface active:bg-border',
                  ].join(' ')}
                >
                  <Text
                    className={[
                      'text-heading font-semibold',
                      key === '⌫' ? 'text-muted' : 'text-text',
                    ].join(' ')}
                  >
                    {key}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
