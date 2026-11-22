import React from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export interface StepProgressProps {
  steps: string[];
  currentStep: number; // 0-indexed
}

export function StepProgress({ steps, currentStep }: StepProgressProps): React.JSX.Element {
  const progress = (currentStep / (steps.length - 1)) * 100;
  const width = useSharedValue(0);

  React.useEffect(() => {
    width.value = withTiming(progress, { duration: 500 });
  }, [progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View className="bg-surface rounded-card p-4 shadow-sm">
      <View className="flex-row items-start justify-between mb-3">
        {steps.map((label, i) => {
          const isDone = i < currentStep;
          const isActive = i === currentStep;
          return (
            <React.Fragment key={label}>
              <View className="items-center" style={{ flex: i === steps.length - 1 ? 0 : undefined }}>
                <View className="flex-row items-center gap-1.5 mb-1">
                  <View
                    className={[
                      'w-5 h-5 rounded-badge items-center justify-center',
                      isDone ? 'bg-success' : isActive ? 'bg-primary' : 'bg-border',
                    ].join(' ')}
                  >
                    {isDone ? (
                      <Text className="text-caption text-background font-semibold">✓</Text>
                    ) : (
                      <Text
                        className={[
                          'text-caption font-semibold',
                          isActive ? 'text-background' : 'text-muted',
                        ].join(' ')}
                      >
                        {i + 1}
                      </Text>
                    )}
                  </View>
                  <Text
                    className={[
                      'text-caption font-semibold',
                      isDone ? 'text-success' : isActive ? 'text-primary' : 'text-muted',
                    ].join(' ')}
                  >
                    {label}
                  </Text>
                </View>
                <Text
                  className={[
                    'text-caption',
                    isDone ? 'text-success' : isActive ? 'text-primary' : 'text-muted',
                  ].join(' ')}
                >
                  {isDone ? 'Done' : isActive ? 'In Progress' : 'Upcoming'}
                </Text>
              </View>
              {i < steps.length - 1 && (
                <View className="flex-1 h-px bg-border self-start mt-2.5 mx-2 rounded-badge" />
              )}
            </React.Fragment>
          );
        })}
      </View>
      {/* Gradient progress bar */}
      <View className="w-full bg-border h-1.5 rounded-badge overflow-hidden">
        <Animated.View
          style={[barStyle, { height: 6, borderRadius: 99 }]}
          className="bg-primary"
        />
      </View>
    </View>
  );
}
