/**
 * app/legal/index.tsx
 * Legal hub screen listing all legal documents and licenses.
 */

import React from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Header } from "@/components/ui/Header";
import { LegalLinksGroup } from "@/components/features/legal/LegalLinksGroup";
import { useSafeBack } from "@/hooks/useSafeBack";
import { useT } from "@/hooks/useT";
import { useAuthStore } from "@/store/authStore";

export default function LegalHubScreen() {
  const { t } = useT();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const onBack = useSafeBack(
    isAuthenticated ? "/(tabs)/profile/settings" : "/(auth)/sign-in"
  );

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={["top"]}>
      <Header title={t("legal.title", "Legal")} onBack={onBack} />
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <LegalLinksGroup />
      </ScrollView>
    </SafeAreaView>
  );
}
