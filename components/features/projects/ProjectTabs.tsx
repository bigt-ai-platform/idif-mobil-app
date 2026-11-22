import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { useRouter, useSegments } from "expo-router";
import { colors, spacing, radius, typography } from "@/constants/token";

interface TabDef {
  key: string;
  label: string;
  badge?: { text: string; color?: string } | { dot: true };
}

const TABS: TabDef[] = [
  { key: "index", label: "Overview" },
  { key: "files", label: "Files", badge: { text: "3" } },
  { key: "team", label: "Team", badge: { text: "4" } },
  {
    key: "funding",
    label: "Funding",
    badge: { text: "$120k", color: colors.primaryFixedDim },
  },
  { key: "proof", label: "Proof", badge: { dot: true } },
];

export function ProjectTabs({ projectId }: { projectId: string }) {
  const router = useRouter();
  const segments = useSegments();

  // For `/projects/[id]` the last segment is `[id]`; for `/projects/[id]/files` it's `files`.
  const last = segments[segments.length - 1];
  const activeTab = last === "[id]" || last === undefined ? "index" : last;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        gap: spacing.md,
        paddingHorizontal: spacing.margin,
      }}
      style={{ backgroundColor: colors.surface }}
    >
      {TABS.map((tab) => {
        const isActive = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            onPress={() => {
              const route =
                tab.key === "index"
                  ? `/projects/${projectId}`
                  : `/projects/${projectId}/${tab.key}`;
              router.replace(route as never);
            }}
            style={{
              paddingBottom: spacing.sm,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              position: "relative",
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[
                typography.titleSm,
                { color: isActive ? colors.primary : colors.onSurfaceVariant },
              ]}
            >
              {tab.label}
            </Text>

            {tab.badge && "dot" in tab.badge && (
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.tertiary,
                }}
              />
            )}

            {tab.badge && "text" in tab.badge && (
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: radius.full,
                  backgroundColor: colors.surfaceContainerHigh,
                }}
              >
                <Text
                  style={[
                    typography.labelXs,
                    { color: tab.badge.color ?? colors.onSurfaceVariant },
                  ]}
                >
                  {tab.badge.text}
                </Text>
              </View>
            )}

            {isActive && (
              <View
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 2,
                  backgroundColor: colors.primary,
                  borderRadius: radius.full,
                  shadowColor: colors.primary,
                  shadowOpacity: 0.8,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 0 },
                  elevation: 4,
                }}
              />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
