import { T } from '@/components/ui/T';
import React, { useRef } from "react";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { View, Text, Pressable, ScrollView, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ShieldCheck, ChevronRight } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { useAuthStore } from "@/store/authStore";
import { authService } from "@/services/authService";
import { useIdifState } from "@/hooks/useIdifState";
import { useProfileStore } from "@/store/profileStore";
import { getEntitlements } from "@/utils/entitlements";
import { useMatches } from "@/hooks/useMatches";
import { AI_ASSIST_ENABLED } from "@/constants/config";
import { useT } from "@/hooks/useT";
import { useNow } from "@/hooks/useNow";

interface ProfileRowProps {
  label: string;
  value?: string;
  onPress: () => void;
  tone?: "default" | "danger";
  last?: boolean;
}

function ProfileRow({
  label,
  value,
  onPress,
  tone = "default",
  last,
}: ProfileRowProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between px-4 py-4 active:bg-surface/50 ${
        !last ? "border-b border-border/30" : ""
      }`}
    >
      <Text
        className={`text-[15px] font-medium ${
          tone === "danger" ? "text-red-400" : "text-text"
        }`}
      >
        {label}
      </Text>
      <View className="flex-row items-center gap-2">
        {value ? <Text className="text-sm text-muted">{value}</Text> : null}
        <ChevronRight size={16} color="#A39B8F" />
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useT();
  const user = useAuthStore((s) => s.user);
  const activeDid = useAuthStore((s) => s.activeDid);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const confirmRef = useRef<BottomSheetModal>(null);

  const state = useIdifState();
  const readIds = useProfileStore((s) => s.readNotificationIds);
  const dismissedIds = useProfileStore((s) => s.dismissedNotificationIds);

  // Derive status values for rows
  const userSubs = state.subscriptions.filter(
    (s) => s.payload.subscriber === activeDid,
  );
  const entitlements = getEntitlements(userSubs);
  const planName = entitlements.plan.name === 'Free'
    ? t('profile.freePlan', 'Free')
    : entitlements.plan.name;

  const kycRecord = state.kyc.find(
    (k) => k.from === activeDid || k.to === activeDid,
  );
  const now = useNow();
  const kycStatus = kycRecord
    ? Date.parse(kycRecord.payload.expiresAt) > now
      ? kycRecord.payload.tier === "accredited"
        ? t('profile.accredited', 'Accredited')
        : t('profile.basic', 'Basic')
      : t('profile.expired', 'Expired')
    : t('profile.notVerified', 'Not verified');

  const userLicenses = state.licenses.filter(
    (l) => l.licensee === activeDid || l.granterDid === activeDid,
  );
  const licenseValue = t('profile.activeLicenses', '{{count}} active', {
    count: userLicenses.length,
  });

  const unreadCount = state.notifications.filter(
    (n) =>
      (!n.forDid || n.forDid === activeDid) &&
      !dismissedIds.includes(n.id) &&
      !readIds.includes(n.id),
  ).length;
  const notifValue =
    unreadCount > 0
      ? t('profile.newCount', '{{count}} new', { count: unreadCount })
      : undefined;
  const { totalCount: matchCount } = useMatches();
  const matchValue = matchCount > 0 ? `${matchCount}` : undefined;

  async function handleLogout() {
    await authService.signOut();
    clearAuth();
    router.replace("/(onboarding)/welcome");
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />

      {/* Header bar */}
      <View className="h-16 px-5 border-b border-border/40 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-lg bg-surface items-center justify-center">
            <ShieldCheck size={20} color="#E0A01B" />
          </View>
          <View>
            <Text className="text-sm font-semibold text-text"><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
            <Text className="text-[10px] text-muted uppercase tracking-wider font-semibold">
              {t("profile.title", "Profile")}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 60,
        }}
      >
        {/* Profile Card / Header */}
        <View className="p-4 rounded-2xl bg-surface border border-border/60 flex-row items-center mb-6">
          <Avatar
            uri={user?.avatarUrl}
            name={user?.name ?? t('profile.member', 'Member')}
            size="lg"
          />
          <View className="ml-3.5 flex-1">
            <Text className="text-lg font-semibold text-text" numberOfLines={1}>
              {user?.name ?? t('profile.idifMember', 'IDIF Member')}
            </Text>
            <Text className="text-xs text-muted font-mono">
              {user?.username ?? activeDid}
            </Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <View className="w-2 h-2 rounded-full bg-emerald-500" />
              <Text className="text-xs text-emerald-400 capitalize">
                {t(`roles.${(user?.role ?? 'creator').toLowerCase()}`, user?.role ?? 'Creator')}
              </Text>
            </View>
          </View>
        </View>

        {/* Real Profile Rows Group */}
        <View className="bg-surface/80 border border-border/60 rounded-2xl overflow-hidden mb-6">
          <ProfileRow
            label={t("profile.editProfile", "Edit profile")}
            value={t("profile.editProfileHint", "Name, role, skills")}
            onPress={() => router.push("/(tabs)/profile/edit" as any)}
          />
          <ProfileRow
            label={t("profile.people", "People")}
            value={t("profile.directory", "Directory")}
            onPress={() => router.push("/people" as any)}
          />
          {AI_ASSIST_ENABLED ? (
            <ProfileRow
              label={t("profile.matches", "Matches")}
              value={matchValue}
              onPress={() => router.push("/matches" as any)}
            />
          ) : null}
          <ProfileRow
            label={t("profile.myLicenses", "My licenses")}
            value={licenseValue}
            onPress={() => router.push("/ip/licenses")}
          />
          <ProfileRow
            label={t("profile.wallet", "Wallet")}
            value={t("profile.viewWallet", "View")}
            onPress={() => router.push("/(tabs)/profile/wallet" as any)}
          />
          <ProfileRow
            label={t("profile.plansAndBilling", "Plans and billing")}
            value={planName}
            onPress={() => router.push("/(tabs)/profile/billing" as any)}
          />
          <ProfileRow
            label={t("profile.identityVerification", "Identity verification")}
            value={kycStatus}
            onPress={() => router.push("/(tabs)/profile/identity" as any)}
          />
          <ProfileRow
            label={t("profile.notifications", "Notifications")}
            value={notifValue}
            onPress={() => router.push("/(tabs)/profile/notifications")}
          />
          <ProfileRow
            label={t("profile.settings", "Settings")}
            value={t("profile.preferences", "Preferences")}
            onPress={() => router.push("/(tabs)/profile/settings" as any)}
          />
          <ProfileRow
            label={t("profile.help", "Help")}
            value={t("profile.faqSupport", "FAQ & support")}
            onPress={() => router.push("/(tabs)/profile/help" as any)}
            last
          />
        </View>

        {/* Sign out */}
        <View className="bg-surface/80 border border-border/60 rounded-2xl overflow-hidden">
          <ProfileRow
            label={t("profile.logOut", "Log out")}
            onPress={() => confirmRef.current?.present()}
            tone="danger"
            last
          />
        </View>

        <Text className="mt-6 text-center text-xs text-muted">
          {t("profile.signedIn", "Signed in securely on this device · DID {{did}}...", { did: activeDid.slice(0, 16) })}
        </Text>
      </ScrollView>

      <ConfirmSheet
        ref={confirmRef}
        title={t("profile.logOutConfirmTitle", "Log out?")}
        description={t("profile.logOutConfirmDesc", "Are you sure you want to log out?")}
        summary={t("profile.logOutConfirmSummary", "Your local session will be cleared and you will return to the welcome screen.")}
        confirmLabel={t("profile.logOut", "Log Out")}
        cancelLabel={t("common.cancel", "Cancel")}
        onConfirm={handleLogout}
        confirmVariant="danger"
      />
    </SafeAreaView>
  );
}
