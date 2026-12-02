import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { useProfileStore } from "@/store/profileStore";
import { Clock, ArrowUpRight } from "lucide-react-native";

interface RecentSearchesProps {
  onSelectQuery: (query: string) => void;
}

const SUGGESTIONS = [
  "Open projects looking for CAD",
  "Campaigns ending soon",
  "Patents in water technology",
];

export function RecentSearches({ onSelectQuery }: RecentSearchesProps) {
  const recentSearches = useProfileStore((s) => s.recentSearches);
  const clearRecentSearches = useProfileStore((s) => s.clearRecentSearches);

  return (
    <View className="py-4 px-4 gap-y-6">
      {/* Recent searches */}
      {recentSearches.length > 0 && (
        <View>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs uppercase tracking-wider text-muted font-medium"><T k="search.recentSearches">{"Recent searches"}</T></Text>
            <Pressable onPress={clearRecentSearches} hitSlop={6}>
              <Text className="text-xs text-primary font-medium"><T k="search.clear">{"Clear"}</T></Text>
            </Pressable>
          </View>
          <View className="divide-y divide-border/30">
            {recentSearches.map((term) => (
              <Pressable
                key={term}
                onPress={() => onSelectQuery(term)}
                className="py-3 flex-row items-center justify-between active:bg-surface/30"
              >
                <View className="flex-row items-center flex-1 mr-2">
                  <Clock size={15} color="#A39B8F" />
                  <Text className="text-sm text-text ml-2.5" numberOfLines={1}>
                    {term}
                  </Text>
                </View>
                <ArrowUpRight size={14} color="#A39B8F" />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Suggested searches */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-2"><T k="search.suggestions">{"Suggestions"}</T></Text>
        <View className="gap-y-2">
          {SUGGESTIONS.map((sug) => (
            <Pressable
              key={sug}
              onPress={() => onSelectQuery(sug)}
              className="py-2.5 px-3 rounded-xl bg-surface/60 border border-border/40 flex-row items-center justify-between active:bg-surface"
            >
              <Text className="text-sm text-text font-medium">{sug}</Text>
              <ArrowUpRight size={14} color="#E0A01B" />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
