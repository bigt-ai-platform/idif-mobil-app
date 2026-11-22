import React from "react";
import { ScrollView, Pressable, Text, View } from "react-native";

export type NotificationFilterKey =
  | "all"
  | "invitations"
  | "funding"
  | "tasks"
  | "account";

interface NotificationFiltersProps {
  activeFilter: NotificationFilterKey;
  onChangeFilter: (filter: NotificationFilterKey) => void;
}

const FILTERS: Array<{ key: NotificationFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "invitations", label: "Invitations" },
  { key: "funding", label: "Funding" },
  { key: "tasks", label: "Tasks" },
  { key: "account", label: "Account" },
];

export function NotificationFilters({
  activeFilter,
  onChangeFilter,
}: NotificationFiltersProps) {
  return (
    <View className="border-b border-border/40">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, columnGap: 20 }}
        className="py-1"
      >
        {FILTERS.map((f) => {
          const isActive = activeFilter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => onChangeFilter(f.key)}
              className="pb-2.5 relative"
            >
              <Text
                className={`text-sm font-semibold ${
                  isActive ? "text-primary" : "text-muted"
                }`}
              >
                {f.label}
              </Text>
              {isActive && (
                <View className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber" />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
