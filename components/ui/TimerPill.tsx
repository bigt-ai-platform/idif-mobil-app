import React from 'react';
import { View, Text } from 'react-native';

export interface TimerPillProps {
  seconds: number;
  isActive?: boolean;
}

export function TimerPill({ seconds, isActive = false }: TimerPillProps): React.JSX.Element {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const formatted = [
    hrs.toString().padStart(2, '0'),
    mins.toString().padStart(2, '0'),
    secs.toString().padStart(2, '0'),
  ].join(':');

  return (
    <View className="flex-row items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-border">
      <View
        className={`w-2 h-2 rounded-full ${
          isActive ? 'bg-tertiary animate-pulse' : 'bg-muted'
        }`}
      />
      <Text className="font-mono text-sm font-semibold text-text tracking-wider">
        {formatted}
      </Text>
    </View>
  );
}
