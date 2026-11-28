/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutable. */
import React from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export interface SkeletonProps {
  width?: number | string;
  height?: number;
  radius?: number;
  className?: string;
  style?: object;
}

/** Single shimmer skeleton block */
export function Skeleton({
  width = '100%',
  height = 16,
  radius = 8,
  className = '',
  style,
}: SkeletonProps): React.JSX.Element {
  const opacity = useSharedValue(0.4);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  React.useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700 }),
        withTiming(0.4, { duration: 700 })
      ),
      -1,
      false
    );
  }, []);

  return (
    <Animated.View
      style={[
        animStyle,
        {
          width: width as number,
          height,
          borderRadius: radius,
          backgroundColor: '#35302A',
          ...style,
        },
      ]}
      className={className}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    />
  );
}

/** Pre-built skeleton for a card row */
export function SkeletonCard(): React.JSX.Element {
  return (
    <View className="bg-surface rounded-card border border-border p-4 gap-y-3">
      <View className="flex-row items-center gap-x-3">
        <Skeleton width={40} height={40} radius={20} />
        <View className="flex-1 gap-y-2">
          <Skeleton height={14} radius={6} />
          <Skeleton width="60%" height={11} radius={6} />
        </View>
      </View>
      <Skeleton height={11} radius={6} />
      <Skeleton width="80%" height={11} radius={6} />
    </View>
  );
}
