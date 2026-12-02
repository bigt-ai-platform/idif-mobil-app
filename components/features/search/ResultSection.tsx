import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";

interface ResultSectionProps {
  title: string;
  count: number;
  onSeeAll?: () => void;
  showSeeAll?: boolean;
  children: React.ReactNode;
}

export function ResultSection({
  title,
  count,
  onSeeAll,
  showSeeAll,
  children,
}: ResultSectionProps) {
  if (count === 0) return null;

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[13px] text-muted font-medium">
          {title}, {count}
        </Text>
        {showSeeAll && count > 3 && onSeeAll && (
          <Pressable onPress={onSeeAll} hitSlop={6}>
            <Text className="text-xs text-primary font-medium"><T k="search.seeAll">{"See all"}</T></Text>
          </Pressable>
        )}
      </View>
      <View className="bg-surface/50 border border-border/50 rounded-2xl px-3.5 divide-y divide-border/20">
        {children}
      </View>
    </View>
  );
}
