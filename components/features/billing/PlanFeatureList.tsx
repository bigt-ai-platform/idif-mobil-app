import React from 'react';
import { View, Text } from 'react-native';
import { Check } from 'lucide-react-native';

interface PlanFeatureListProps {
  features: readonly string[];
}

export function PlanFeatureList({ features }: PlanFeatureListProps) {
  return (
    <View className="gap-y-2 my-3">
      {features.map((feat, idx) => (
        <View key={idx} className="flex-row items-center">
          <View className="w-4 h-4 rounded-full bg-primary/15 items-center justify-center mr-2">
            <Check size={11} color="#E0A01B" />
          </View>
          <Text className="text-xs text-text/90 font-medium">{feat}</Text>
        </View>
      ))}
    </View>
  );
}
