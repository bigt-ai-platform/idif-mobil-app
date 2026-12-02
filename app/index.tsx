import { T } from '@/components/ui/T';
import React, { useEffect, useState } from "react";
import { StatusBar, Text, View } from "react-native";
import { useRouter, useRootNavigationState } from "expo-router";
import * as Application from "expo-application";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LockKeyhole, ShieldCheck } from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";
import { SplashMark } from "@/components/features/onboarding";

const colors = {
  background: "#16130E",
  surface: "#1E1B16",
  outline: "#9D8F7A",
  muted: "#D5C4AE",
  primary: "#FFBB39",
  success: "#61DE97",
};

export default function SplashScreen() {
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, hasSeenOnboarding, hasHydrated } = useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Initial loading/verification delay for the splash
    const timer = setTimeout(() => setReady(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && hasHydrated && navigationState?.key) {
      if (isAuthenticated) {
        router.replace("/(tabs)");
      } else if (!hasSeenOnboarding) {
        router.replace("/(onboarding)");
      } else {
        router.replace("/(auth)/sign-in");
      }
    }
  }, [
    ready,
    hasHydrated,
    navigationState?.key,
    isAuthenticated,
    hasSeenOnboarding,
    router,
  ]);

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View
        className="flex-row items-center justify-between"
        style={{ paddingHorizontal: 24, paddingTop: insets.top + 16 }}
      >
        <View
          className="flex-row items-center rounded-full"
          style={{
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderWidth: 1,
            borderColor: "rgba(80,69,52,0.4)",
            backgroundColor: colors.surface,
          }}
        >
          <View
            className="rounded-full"
            style={{
              width: 8,
              height: 8,
              backgroundColor: colors.success,
              shadowColor: colors.success,
              shadowOpacity: 0.7,
              shadowRadius: 6,
            }}
          />
          <Text
            style={{
              color: colors.muted,
              fontFamily: "Inter_500Medium",
              fontSize: 12,
            }}
          ><T k="auto.944cfd74c2">{"Secure & Private"}</T></Text>
        </View>

        <View className="flex-row items-center" style={{ gap: 6 }}>
          <ShieldCheck size={15} color={colors.primary} />
          <Text
            style={{
              color: colors.outline,
              fontFamily: "Inter_500Medium",
              fontSize: 12,
            }}
          >
            v{Application.nativeApplicationVersion ?? Application.applicationId ?? "1.0"}
          </Text>
        </View>
      </View>

      <View
        className="flex-1 items-center justify-center"
        style={{ paddingHorizontal: 12 }}
      >
        <SplashMark />
      </View>

      <View
        className="items-center"
        style={{
          gap: 8,
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <View
          className="flex-row items-center justify-center"
          style={{ gap: 8 }}
        >
          <LockKeyhole size={16} color={colors.primary} />
          <Text
            style={{
              color: colors.muted,
              fontFamily: "Inter_500Medium",
              fontSize: 12,
              letterSpacing: 0.2,
            }}
          ><T k="auto.7f5a6512ad">{"End-to-end encrypted"}</T></Text>
          <Text style={{ color: colors.outline, opacity: 0.5, fontSize: 12 }}>
            •
          </Text>
          <Text
            style={{
              color: colors.outline,
              fontFamily: "Inter_400Regular",
              fontSize: 12,
            }}
          ><T k="auto.e099ddefae">{"Sovereign Vault"}</T></Text>
        </View>
        <View
          className="rounded-full"
          style={{
            width: 48,
            height: 4,
            backgroundColor: "#38342E",
            marginTop: 8,
            opacity: 0.6,
          }}
        />
      </View>
    </View>
  );
}
