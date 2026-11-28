import React from "react";
import { View, Text, Pressable } from "react-native";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";
import { Icon } from "./Icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useT } from "@/hooks/useT";

const TAB_ORDER = [
  "index",
  "projects",
  "publish",
  "funding/index",
  "profile",
] as const;

const ICONS: Record<(typeof TAB_ORDER)[number], string> = {
  index: "layout-dashboard",
  projects: "folder",
  publish: "shield-check",
  "funding/index": "sparkles",
  profile: "user",
};

const TAB_LABELS: Record<(typeof TAB_ORDER)[number], [string, string]> = {
  index: ["home.dashboard", "Home"],
  projects: ["home.projects", "Projects"],
  publish: ["publish.title", "Publish"],
  "funding/index": ["funding.title", "Funding"],
  profile: ["tabs.profile", "Profile"],
};

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const focusedRoute = state.routes[state.index];
  const focusedOptions = focusedRoute
    ? descriptors[focusedRoute.key]?.options
    : undefined;

  if (focusedOptions?.tabBarStyle?.display === "none") return null;

  return (
    <View
      className="absolute bottom-0 w-full"
      style={{
        paddingBottom: insets.bottom,
        backgroundColor: "rgba(30,27,22,0.96)",
        borderTopWidth: 1,
        borderTopColor: "rgba(56,52,46,0.72)",
        shadowColor: "#000000",
        shadowOpacity: 0.42,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: -8 },
        elevation: 18,
      }}
    >
      <View
        className="flex-row items-center justify-around"
        style={{ height: 80, paddingHorizontal: 4 }}
      >
        {state.routes
          .filter((route: any) => route.name in ICONS)
          .map((route: any) => {
            const index = state.routes.findIndex((r: any) => r.key === route.key);
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const tabKey = route.name as keyof typeof TAB_LABELS;
            const [tKey, fallback] = TAB_LABELS[tabKey] ?? [undefined, options.title ?? route.name];
            const label = tKey ? t(tKey, fallback) : fallback;
            const isPublish = route.name === "publish";
            const iconName = ICONS[route.name as keyof typeof ICONS];

            const onPress = () => {
              Haptics.selectionAsync();
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };



            if (isPublish) {
              return (
                <View
                  key={route.key}
                  className="items-center"
                  style={{ width: 56, marginTop: -20 }}
                >
                  <Pressable
                    onPress={onPress}
                    testID={`tab-${route.name.replace('/', '-')}`}
                    accessibilityRole="tab"
                    accessibilityLabel="Publish Intellectual Property"
                    accessibilityState={isFocused ? { selected: true } : {}}
                    className="items-center justify-center rounded-full active:scale-90"
                    style={{
                      width: 56,
                      height: 56,
                      backgroundColor: "#FFBB39",
                      shadowColor: "#E0A01B",
                      shadowOpacity: 0.38,
                      shadowRadius: 14,
                      shadowOffset: { width: 0, height: 2 },
                      elevation: 9,
                    }}
                  >
                    <Icon name={iconName} size={28} color="#432C00" />
                  </Pressable>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: "#9D8F7A",
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 9,
                      marginTop: 4,
                    }}
                  >
                    {label}
                  </Text>
                </View>
              );
            }

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                testID={`tab-${route.name.replace('/', '-')}`}
                className="items-center justify-center active:scale-95"
                style={{ width: 56, height: 56 }}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={isFocused ? { selected: true } : {}}
              >
                <Icon
                  name={iconName}
                  size={24}
                  color={isFocused ? "#FFBB39" : "#9D8F7A"}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    color: isFocused ? "#FFBB39" : "#9D8F7A",
                    fontFamily: isFocused
                      ? "Inter_600SemiBold"
                      : "Inter_500Medium",
                    fontSize: 9,
                    marginTop: 4,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
      </View>
    </View>
  );
}
