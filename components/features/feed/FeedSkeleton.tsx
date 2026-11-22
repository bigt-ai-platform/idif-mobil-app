import React from 'react';
import { View } from 'react-native';

export function FeedSkeleton() {
  return (
    <View className="py-2 gap-y-4">
      {[1, 2, 3].map((key) => (
        <View key={key} className="py-3 border-b border-border/30">
          <View className="flex-row items-center mb-2">
            <View className="w-10 h-10 rounded-full bg-border/40" />
            <View className="ml-3 flex-1 gap-y-1">
              <View className="w-28 h-3.5 rounded bg-border/40" />
              <View className="w-16 h-3 rounded bg-border/30" />
            </View>
          </View>
          <View className="ml-[52px] gap-y-1.5">
            <View className="w-full h-3.5 rounded bg-border/30" />
            <View className="w-4/5 h-3.5 rounded bg-border/30" />
            <View className="w-2/3 h-3.5 rounded bg-border/30" />
          </View>
        </View>
      ))}
    </View>
  );
}
