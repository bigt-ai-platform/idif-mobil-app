import { T } from '@/components/ui/T';
import React from "react";
import { View, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { HeroGradient } from "@/constants/theme";

export interface FundingProgressProps {
  progressPercent: number;
  height?: number;
  showPercentLabel?: boolean;
}

export function FundingProgress({
  progressPercent,
  height = 8,
  showPercentLabel = false,
}: FundingProgressProps): React.JSX.Element {
  const clampedWidth = Math.max(0, Math.min(progressPercent, 100));
  const displayPercent = Math.round(progressPercent);

  return (
    <View className="w-full">
      {showPercentLabel && (
        <View className="flex-row justify-between mb-1">
          <Text className="text-xs text-stone-400"><T k="projects.progress">{"Progress"}</T></Text>
          <Text className="text-xs font-semibold text-primary/90">
            {displayPercent}%
          </Text>
        </View>
      )}
      <View
        className="w-full bg-stone-800 rounded-full overflow-hidden"
        style={{ height }}
      >
        <LinearGradient
          colors={HeroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            width: `${clampedWidth}%`,
            height: "100%",
            borderRadius: 9999,
          }}
        />
      </View>
    </View>
  );
}
