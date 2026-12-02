import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ShieldCheck, ChevronLeft } from "lucide-react-native";
import { Screen, Button, Card } from "@/components/ui";
import { useWalletStore } from "@/store/walletStore";
import { useToast } from "@/hooks";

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

function LockedAppBar({ onBack }: { onBack: () => void }) {
  return (
    <View
      className="flex-row items-center"
      style={{
        height: 64,
        paddingHorizontal: 20,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(80,69,52,0.2)",
      }}
    >
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={10}
        className="items-center justify-center"
        style={{ width: 32, height: 32, marginRight: 12 }}
      >
        <ChevronLeft size={22} color={colors.muted} strokeWidth={2} />
      </Pressable>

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
          ><T k="ledger.walletLocked">{"Wallet locked"}</T></Text>
        </View>
      </View>
    </View>
  );
}

export default function WalletLockedRoute() {
  const router = useRouter();
  const toast = useToast();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const [unlocking, setUnlocking] = useState(false);
  const [password, setPassword] = useState("");
  const unlockWallet = useWalletStore((s) => s.unlock);
  const hasWallet = useWalletStore((s) => s.hasWallet);
  const passwordProtected = useWalletStore((s) => s.passwordProtected);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  }

  async function unlock() {
    if (unlocking) return;
    setUnlocking(true);
    try {
      const ok = await unlockWallet(
        "Unlock your IDIF wallet key",
        passwordProtected ? password : undefined,
      );
      if (!ok) return;

      toast.show("Wallet key unlocked");
      if (returnTo === "publish") {
        router.replace("/(tabs)/publish/review");
      } else if (returnTo === "campaign") {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/(tabs)/funding");
        }
      } else if (returnTo === "version") {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/(tabs)/projects");
        }
      } else if (returnTo === "worklog") {
        router.replace("/worklog");
      } else if (returnTo && returnTo.startsWith("/")) {
        // Only known in-app screens may be resumed after unlock. A crafted
        // returnTo must never be able to bounce the user to an arbitrary path.
        const allowed = [
          "/(tabs)/publish/review",
          "/(tabs)/funding",
          "/(tabs)/projects",
          "/funding",
          "/funding/create",
          "/funding/support",
          "/funding/campaign",
          "/projects",
          "/worklog",
          "/profile",
          "/settings",
          "/messages",
          "/notifications",
          "/wallet-keys",
          "/people",
          "/ip",
          "/proof",
          "/verify",
          "/join",
          "/campaign",
          "/files",
          "/tasks",
          "/matches",
          "/apply",
          "/account",
          "/legal",
          "/search",
          "/ledger",
          "/c",
        ];
        const target = allowed.find(
          (route) => returnTo === route || returnTo.startsWith(`${route}/`),
        );
        if (target) {
          router.replace(returnTo as any);
        } else if (router.canGoBack()) {
          router.back();
        } else {
          goBack();
        }
      } else if (router.canGoBack()) {
        router.back();
      } else {
        goBack();
      }
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <Screen padded={false} scroll={false}>
      <LockedAppBar onBack={goBack} />

      <View style={{ flex: 1 }}>
        <Screen padded scroll>
          <Card>
            <View className="items-center" style={{ marginTop: 8 }}>
              <View
                className="items-center justify-center"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: colors.surface,
                }}
              >
                <ShieldCheck
                  size={28}
                  color={colors.primary}
                  strokeWidth={1.8}
                />
              </View>
            </View>

            <Text
              className="font-display text-2xl font-semibold text-text"
              style={{ marginTop: 20, textAlign: "center" }}
            ><T k="ledger.walletLocked">{"Wallet locked"}</T></Text>
            <Text
              className="text-muted"
              style={{
                marginTop: 8,
                textAlign: "center",
                lineHeight: 20,
                paddingHorizontal: 8,
              }}
            >
              {passwordProtected
                ? "Your wallet file is password-protected. Enter the wallet password to load the keys. Nothing can be signed while it is locked."
                : "Your wallet key stays locked until this device approves the signature. Unlock with your PIN, fingerprint or face. Nothing can be signed while it is locked."}
            </Text>

            <View style={{ marginTop: 24, gap: 12 }}>
              {hasWallet ? (
                passwordProtected ? (
                  <>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Wallet password"
                      placeholderTextColor="#7A7265"
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 12,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        color: colors.text,
                        fontSize: 14,
                      }}
                    />
                    <Button
                      label={unlocking ? "Unlocking…" : "Unlock with password"}
                      onPress={unlock}
                      disabled={unlocking}
                    />
                  </>
                ) : (
                  <Button
                    label={unlocking ? "Unlocking…" : "Unlock with device"}
                    onPress={unlock}
                    disabled={unlocking}
                  />
                )
              ) : (
                <Button
                  label="Create or import wallet"
                  onPress={() => router.replace("/wallet-keys" as never)}
                />
              )}
            </View>

            <View style={{ marginTop: 12 }}>
              <Button label="Cancel" variant="ghost" onPress={goBack} />
            </View>
          </Card>
        </Screen>
      </View>
    </Screen>
  );
}
