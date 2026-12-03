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
  DemoDataSection,
  DevSection,
} from "../../../../components/features/settings";
import { useSettingsStore } from "../../../../store/settingsStore";
import { LanguageSelectRow } from "@/components/ui/LanguageSwitch";
import { useT } from "@/hooks/useT";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import {
  ShieldCheck,
  CreditCard,
  KeyRound,
  FileCode,
  Layers,
  Globe,
  Download,
  RefreshCw,
  Trash2,
  UserX,
} from "lucide-react-native";
import { AiActivityList } from "@/components/features/search/AiActivityList";
import { LegalLinksGroup } from "@/components/features/legal/LegalLinksGroup";
import { DEV_TOOLS_ENABLED, UPDATER_ENABLED } from "@/constants/config";
import {
  DEFAULT_PAYMENT_CHAIN_ID,
  displayL1OrderUrl,
  isTestnetWallet,
} from "@/constants/chains";

const TAB_BAR_HEIGHT = 80;

export default function SettingsScreen() {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { current, checking, installing, progress, check } = useAppUpdate();
  const {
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
            testID="settings-export-row"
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
          <LanguageSelectRow label={t("settings.language", "Language")} />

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

        {DEV_TOOLS_ENABLED ? <DemoDataSection /> : null}

        {/* Network — deployment-controlled, read-only (same config as ../wallet) */}
        <SettingsGroup title={t("settings.networkSection", "Network")}>
          <SettingsRow
            icon={Globe}
            label={t("settings.walletNetwork", "Wallet network")}
            value={
              isTestnetWallet()
                ? t("settings.testnet", "Testnet")
                : t("settings.mainnet", "Mainnet")
            }
            subtitle={isTestnetWallet() ? "test" : "org.bigt-ai.production"}
            showChevron={false}
          />
          <SettingsRow
            icon={Layers}
            label={t("settings.paymentRail", "Default payment rail")}
            value={DEFAULT_PAYMENT_CHAIN_ID}
            subtitle={t(
              "settings.paymentRailDesc",
              "L1 order-match chain · fee-free",
            )}
            showChevron={false}
          />
          <SettingsRow
            icon={Layers}
            label={t("settings.l1OrderChain", "L1 order chain")}
            value={DEFAULT_PAYMENT_CHAIN_ID}
            subtitle={displayL1OrderUrl()}
            showChevron={false}
          />
        </SettingsGroup>

        {/* App updates — only the S3 APK channel self-updates (Play policy). */}
        {UPDATER_ENABLED ? (
          <SettingsGroup title={t("updates.title", "App updates")}>
            <SettingsRow
              icon={Download}
              label={t("updates.current", "Installed version")}
              value={`${current.versionName} (${current.versionCode})`}
              showChevron={false}
            />
            <SettingsRow
              icon={RefreshCw}
              label={
                checking
                  ? t("updates.checking", "Checking…")
                  : installing
                    ? `${t("updates.installing", "Installing…")}${
                        progress !== null ? ` ${Math.round(progress * 100)}%` : ""
                      }`
                    : t("updates.check", "Check for updates")
              }
              onPress={() => void check(true)}
              showChevron={!checking && !installing}
            />
          </SettingsGroup>
        ) : null}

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

        {/* Developer Section — dev/demo builds only */}
        {DEV_TOOLS_ENABLED ? <DevSection /> : null}

        {/* Sign Out */}
        {/* <LogoutRow /> */}
      </ScrollView>
    </SafeAreaView>
  );
}
