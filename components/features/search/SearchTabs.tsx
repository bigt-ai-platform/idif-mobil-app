import React from "react";
import { ScrollView, Pressable, Text, View } from "react-native";
import { AI_ASSIST_ENABLED } from "@/constants/config";

export type SearchTabKey =
  | "all"
  | "ideas"
  | "projects"
  | "people"
  | "campaigns"
  | "ask";

interface SearchTabsProps {
  activeTab: SearchTabKey;
  onChangeTab: (tab: SearchTabKey) => void;
}

const TABS: Array<{ key: SearchTabKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "ideas", label: "Ideas" },
  { key: "projects", label: "Projects" },
  { key: "people", label: "People" },
  { key: "campaigns", label: "Campaigns" },
  { key: "ask", label: "Ask IDIF" },
];

export function SearchTabs({ activeTab, onChangeTab }: SearchTabsProps) {
  return (
    <View className="border-b border-border/40">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, columnGap: 20 }}
        className="py-1"
      >
        {TABS.filter(
          (tab) => AI_ASSIST_ENABLED || tab.key !== "ask",
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onChangeTab(tab.key)}
              className="pb-2.5 relative"
            >
              <Text
                className={`text-sm font-semibold ${
                  isActive ? "text-primary" : "text-muted"
                }`}
              >
                {tab.label}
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
