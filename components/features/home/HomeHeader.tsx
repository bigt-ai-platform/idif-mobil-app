import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Text, View } from "react-native";
import { Bell, ShieldCheck } from "lucide-react-native";
import { Avatar } from "@/components/ui";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "expo-router";
import { Colors } from "@/constants/theme";
import { useT } from "@/hooks/useT";

export function HomeAppBar(): React.JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { t } = useT();

  return (
    <View
      className="flex-row items-center justify-between"
      style={{
        height: 56,
        paddingHorizontal: 20,
        backgroundColor: Colors.background,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(80,69,52,0.25)",
      }}
    >
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <View
          className="items-center justify-center"
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            backgroundColor: Colors.surfaceHigh,
          }}
        >
          <ShieldCheck size={18} color={Colors.primary} strokeWidth={2} />
        </View>
        <Text
          style={{
            color: Colors.text,
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 16,
            letterSpacing: 0.2,
          }}
        ><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
      </View>

      <View className="flex-row items-center" style={{ gap: 4 }}>
        <Pressable
          onPress={() => router.push("/search")}
          accessibilityRole="button"
          accessibilityLabel="Search"
          className="px-2.5 py-1.5 rounded-lg"
          hitSlop={6}
        >
          <Text
            style={{
              color: Colors.primary,
              fontFamily: "Inter_600SemiBold",
              fontSize: 13,
            }}
          >
          {t("greeting.search", "Search")}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/(tabs)/profile/notifications")}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          className="items-center justify-center"
          style={{ width: 40, height: 40 }}
          hitSlop={6}
        >
          <Bell size={20} color={Colors.muted} strokeWidth={1.8} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/(tabs)/profile")}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          className="items-center justify-center"
          style={{ width: 40, height: 40 }}
          hitSlop={6}
        >
          <Avatar
            uri={user?.avatarUrl}
            name={user?.name ?? "IDIF Member"}
            size="sm"
          />
        </Pressable>
      </View>
    </View>
  );
}

export function HomeHeader({
  publishedProjects,
}: {
  publishedProjects: number;
}): React.JSX.Element {
  const user = useAuthStore((s) => s.user);
  const { t } = useT();
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t("greeting.morning", "Good morning")
      : hour < 18
        ? t("greeting.afternoon", "Good afternoon")
        : t("greeting.evening", "Good evening");
  const firstName = (user?.name || "there").split(" ")[0];

  return (
    <View style={{ gap: 4 }}>
      <Text
        numberOfLines={1}
        style={{
          color: Colors.text,
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 24,
          lineHeight: 30,
        }}
      >
        {greeting}, {firstName}
      </Text>
      <Text
        style={{
          color: Colors.muted,
          fontFamily: "Inter_400Regular",
          fontSize: 14,
          lineHeight: 20,
        }}
      >
        {publishedProjects > 0
          ? t("greeting.projectsOnLedger", "{{count}} projects on your ledger", { count: publishedProjects })
          : t("greeting.workspaceReady", "Your workspace is ready")}
      </Text>
    </View>
  );
}
