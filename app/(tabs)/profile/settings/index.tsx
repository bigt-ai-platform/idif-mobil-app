import React from "react";
import { View, ScrollView, StatusBar } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "../../../../components/ui/Header";
import {
  SettingsGroup,
  SettingsRow,
  SwitchRow,
  SegmentedRow,
  DevSection,
  LogoutRow,
} from "../../../../components/features/settings";
import { useSettingsStore } from "../../../../store/settingsStore";
import { useT } from "@/hooks/useT";
import {
  Globe,
  ShieldCheck,
  CreditCard,
  KeyRound,
  FileCode,
  Layers,
  Download,
  Trash2,
  UserX,
} from "lucide-react-native";
import { AiActivityList } from "@/components/features/search/AiActivityList";
import { LegalLinksGroup } from "@/components/features/legal/LegalLinksGroup";

const TAB_BAR_HEIGHT = 80;

export default function SettingsScreen() {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    locale,
    setLocale,
    previewEscrow,
    setPreviewEscrow,
    showTechDetails,
    setShowTechDetails,
  } = useSettingsStore();

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t("settings.title", "Settings")} showBack />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24,
        }}
      >
        {/* Account & Security */}
        <SettingsGroup
          title={t("settings.accountSection", "Account & Security")}
        >
          <SettingsRow
            icon={KeyRound}
            label={t("settings.securityAndKeys", "Security & Keys")}
            onPress={() =>
              router.push("/(tabs)/profile/settings/security" as any)
            }
          />
          <SettingsRow
            icon={ShieldCheck}
            label={t("identity.title", "Identity Verification")}
            onPress={() => router.push("/(tabs)/profile/identity" as any)}
          />
          <SettingsRow
            icon={CreditCard}
            label={t("billing.title", "Plans & Billing")}
            onPress={() => router.push("/(tabs)/profile/billing" as any)}
          />
          <SettingsRow
            icon={Download}
            label={t("account.exportTitle", "Export my data")}
            onPress={() => router.push("/account/export" as any)}
          />
          <SettingsRow
            icon={Trash2}
            label={t("account.deleteTitle", "Delete account")}
            destructive
            onPress={() => router.push("/account/delete" as any)}
          />
        </SettingsGroup>

        {/* Preferences */}
        <SettingsGroup title={t("settings.preferencesSection", "Preferences")}>
          <SegmentedRow
            icon={Globe}
            label={t("settings.language", "Language")}
            value={locale}
            options={[
              { label: "English", value: "en" },
              { label: "Deutsch", value: "de" },
            ]}
            onValueChange={(val) => setLocale(val as any)}
          />

          <SwitchRow
            icon={Layers}
            label={t("settings.previewEscrow", "Preview Escrow")}
            subtitle={t(
              "settings.previewEscrowDesc",
              "Show milestone escrow status on campaigns",
            )}
            value={previewEscrow}
            onValueChange={setPreviewEscrow}
          />

          <SwitchRow
            icon={FileCode}
            label={t("settings.showTechDetails", "Show Technical Details")}
            subtitle={t(
              "settings.showTechDetailsDesc",
              "Display raw hashes, CIDs, and block heights",
            )}
            value={showTechDetails}
            onValueChange={setShowTechDetails}
          />
        </SettingsGroup>

        {/* Privacy & AI Activity */}
        <SettingsGroup title={t("settings.privacySection", "Privacy")}>
          <SettingsRow
            icon={UserX}
            label={t("block.blockedUsers", "Blocked users")}
            onPress={() => router.push("/safety/blocked" as any)}
          />
          <View className="p-4 bg-surface border-t border-border/40">
            <AiActivityList />
          </View>
        </SettingsGroup>

        {/* Legal */}
        <View className="mb-4">
          <LegalLinksGroup />
        </View>

        {/* Developer Section */}
        <DevSection />

        {/* Sign Out */}
        {/* <LogoutRow /> */}
      </ScrollView>
    </SafeAreaView>
  );
}
