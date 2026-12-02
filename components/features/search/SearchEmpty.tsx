import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { SearchX } from "lucide-react-native";

interface SearchEmptyProps {
  query: string;
  onClear: () => void;
}

export function SearchEmpty({ query, onClear }: SearchEmptyProps) {
  return (
    <View className="py-16 items-center px-6">
      <View className="w-12 h-12 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
        <SearchX size={24} color="#A39B8F" />
      </View>
      <Text className="text-base font-semibold text-text text-center">
        Nothing found for &quot;{query}&quot;
      </Text>
      <Text className="text-sm text-muted text-center mt-1"><T k="auto.364eca0b40">{"Try adjusting your keywords or clearing the search."}</T></Text>
      <Pressable
        onPress={onClear}
        className="mt-4 px-4 py-2 rounded-xl bg-surface border border-border/80 active:bg-surface/60"
      >
        <Text className="text-xs font-semibold text-primary"><T k="auto.67300d0fed">{"Clear search"}</T></Text>
      </Pressable>
    </View>
  );
}
