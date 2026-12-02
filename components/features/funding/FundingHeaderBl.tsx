import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Text, View } from "react-native";
import { Bell, ShieldCheck } from "lucide-react-native";
import { Avatar } from "@/components/ui";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "expo-router";

const colors = {
  background: "#16130E",
  surface: "#2D2924",
  text: "#E9E1D8",
  outline: "#9D8F7A",
  muted: "#D5C4AE",
  primary: "#FFBB39",
  success: "#61DE97",
  alert: "#FE581B",
};

export function FundingHeaderBl(): React.JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  return (
    <View
      className="flex-row items-center justify-between"
      style={{
        height: 64,
        paddingHorizontal: 20,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(80,69,52,0.2)",
      }}
    >
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <View
          className="items-center justify-center"
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: colors.surface,
          }}
        >
          <ShieldCheck size={20} color={colors.primary} strokeWidth={1.8} />
        </View>
        <View>
          <Text
            style={{
              color: colors.text,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 14,
              lineHeight: 18,
              letterSpacing: 0.4,
            }}
          ><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
          <Text
            style={{
              color: colors.outline,
              fontFamily: "Inter_600SemiBold",
              fontSize: 9,
              lineHeight: 12,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          ><T k="projects.funding">{"Funding"}</T></Text>
        </View>
      </View>

      <View className="flex-row items-center" style={{ gap: 8 }}>
        <Pressable
          onPress={() => router.push("/(tabs)/profile/notifications")}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          className="items-center justify-center"
          style={{ width: 44, height: 44 }}
          hitSlop={6}
        >
          <Bell size={22} color={colors.muted} />
        </Pressable>
        <Pressable
          onPress={() => router.push("/(tabs)/profile")}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          className="items-center justify-center"
          style={{ width: 44, height: 44 }}
          hitSlop={6}
        >
          <View style={{ position: "relative" }}>
            <Avatar
              uri={user?.avatarUrl}
              name={user?.name ?? "IDIF Member"}
              size="sm"
            />
            <View
              className="absolute rounded-full"
              style={{
                width: 10,
                height: 10,
                right: 0,
                bottom: 0,
                backgroundColor: colors.success,
                borderWidth: 2,
                borderColor: colors.background,
              }}
            />
          </View>
        </Pressable>
      </View>
    </View>
  );
}
