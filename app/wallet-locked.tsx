import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ShieldCheck, ChevronLeft } from "lucide-react-native";
import { Screen, Button, Card } from "@/components/ui";
import { useAuthStore } from "@/store/authStore";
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
          >
            IDIF
          </Text>
          <Text
            style={{
              color: colors.outline,
              fontFamily: "Inter_600SemiBold",
              fontSize: 9,
              lineHeight: 12,
              letterSpacing: 1,
              textTransform: "uppercase",
            }}
          >
            Wallet locked
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function WalletLockedRoute() {
  const router = useRouter();
  const toast = useToast();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const [pin, setPin] = useState("");
  const unlockWallet = useAuthStore((s) => s.unlockWallet);

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/profile");
    }
  }

  function unlock(method: "smart-id" | "pin") {
    if (method === "pin" && pin.length < 4) {
      toast.show("PIN must be at least 4 digits");
      return;
    }
    unlockWallet();
    toast.show("Wallet unlocked");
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
    } else if (returnTo && returnTo.startsWith("/")) {
      router.replace(returnTo as any);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      goBack();
    }
  }

  return (
    <Screen padded={false} scroll={false}>
      <LockedAppBar onBack={goBack} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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
            >
              Wallet locked
            </Text>
            <Text
              className="text-muted"
              style={{
                marginTop: 8,
                textAlign: "center",
                lineHeight: 20,
                paddingHorizontal: 8,
              }}
            >
              Unlock with Smart ID or PIN before signing a record. Nothing can
              be signed while the wallet is locked.
            </Text>

            {/* Smart ID — centered */}
            <View
              className="flex items-center justify-center w-50 mx-auto"
              style={{ marginTop: 24, alignItems: "center" }}
            >
              <Button
                label="Unlock with Smart ID"
                onPress={() => unlock("smart-id")}
              />
            </View>

            {/* "or" divider — centered, constrained width */}
            <View
              className="flex-row items-center self-center"
              style={{ marginTop: 20, gap: 12, width: "80%" }}
            >
              <View
                style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: "rgba(157,143,122,0.25)",
                }}
              />
              <Text
                className="text-xs uppercase text-muted"
                style={{ letterSpacing: 1 }}
              >
                or
              </Text>
              <View
                style={{
                  flex: 1,
                  height: 1,
                  backgroundColor: "rgba(157,143,122,0.25)",
                }}
              />
            </View>

            {/* PIN input — centered, constrained width */}
            <View
              className="self-center"
              style={{ marginTop: 16, width: "80%" }}
            >
              <TextInput
                value={pin}
                onChangeText={setPin}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={8}
                placeholder="Enter PIN"
                placeholderTextColor="#A39B8F"
                className="h-12 w-full rounded-btn border border-border bg-background px-4 text-text"
                style={{ textAlign: "center", letterSpacing: 4 }}
              />
            </View>

            {/* Unlock with PIN — centered, constrained width */}
            <View
              className="self-center"
              style={{ marginTop: 12, width: "80%" }}
            >
              <Button
                label="Unlock with PIN"
                variant="secondary"
                onPress={() => unlock("pin")}
              />
            </View>

            <View style={{ marginTop: 12 }}>
              <Button label="Cancel" variant="ghost" onPress={goBack} />
            </View>
          </Card>
        </Screen>
      </KeyboardAvoidingView>
    </Screen>
  );
}
