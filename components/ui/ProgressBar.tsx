import React from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

export interface ProgressBarProps {
  /** 0–100 */
  progress: number;
  height?: number;
  color?: string;
  trackColor?: string;
  animated?: boolean;
}

export function ProgressBar({
  progress,
  height = 6,
  color = Colors.primary,
  trackColor = Colors.border,
  animated = true,
}: ProgressBarProps): React.JSX.Element {
  const width = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  // Animate on mount and when progress changes
  React.useEffect(() => {
    width.value = withTiming(Math.min(Math.max(progress, 0), 100), {
      duration: animated ? 600 : 0,
    });
  }, [progress]);

  return (
    <View
      style={{ height, backgroundColor: trackColor, borderRadius: height / 2 }}
      className="overflow-hidden w-full"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: progress }}
    >
      <Animated.View
        style={[
          animatedStyle,
          { height, backgroundColor: color, borderRadius: height / 2 },
        ]}
      />
    </View>
  );
}
