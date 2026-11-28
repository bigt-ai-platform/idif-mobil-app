/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutable. */
import React from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { Colors } from '@/constants/theme';

export interface SlideDotsProps {
  count: number;
  activeIndex: number;
}

export function SlideDots({ count, activeIndex }: SlideDotsProps): React.JSX.Element {
  return (
    <View className="flex-row items-center gap-x-2">
      {Array.from({ length: count }, (_, i) => (
        <DotItem key={i} active={i === activeIndex} />
      ))}
    </View>
  );
}

function DotItem({ active }: { active: boolean }): React.JSX.Element {
  const width = useSharedValue(active ? 28 : 8);

  const animStyle = useAnimatedStyle(() => ({
    width: width.value,
  }));

  React.useEffect(() => {
    width.value = withTiming(active ? 28 : 8, { duration: 300 });
  }, [active]);

  return (
    <Animated.View
      style={[
        animStyle,
        {
          height: 8,
          borderRadius: 99,
          backgroundColor: active ? Colors.primary : Colors.border,
        },
      ]}
    />
  );
}
