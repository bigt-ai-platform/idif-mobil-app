import React from 'react';
import { View, Text } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

export interface PasswordStrengthProps {
  score: number; // 0 to 4
}

const STRENGTH_COLORS = [
  Colors.danger,
  Colors.danger,
  Colors.primary,
  Colors.success,
  Colors.success,
];

const STRENGTH_LABELS = ['Weak', 'Weak', 'Fair', 'Good', 'Strong'];

export function PasswordStrength({ score }: PasswordStrengthProps): React.JSX.Element {
  const safeScore = Math.min(Math.max(score, 0), 4);
  const color = STRENGTH_COLORS[safeScore];
  
  return (
    <View className="mt-2">
      <View className="flex-row items-center gap-x-1.5 mb-1">
        {[0, 1, 2, 3].map((idx) => (
          <View key={idx} className="flex-1 h-1.5 rounded-full bg-border overflow-hidden">
            <View
              className="h-full rounded-full"
              style={{
                backgroundColor: idx < safeScore ? color : 'transparent',
              }}
            />
          </View>
        ))}
      </View>
      {score > 0 && (
        <Text className="text-label text-right" style={{ color }}>
          {STRENGTH_LABELS[safeScore]}
        </Text>
      )}
    </View>
  );
}
