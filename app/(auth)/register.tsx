import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Clipboard from "expo-clipboard";
import {
  ArrowLeft,
  ShieldCheck,
  Check,
  Copy,
  KeyRound,
  Fingerprint,
  ArrowRight,
} from "lucide-react-native";

import {
  RegisterStepIdentity,
  type RegisterProfileData,
} from "@/components/features/auth";
import { registerProfileSchema } from "@/schemas/auth";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { useProfileStore } from "@/store/profileStore";
import { useWalletStore } from "@/store/walletStore";
import { useToast } from "@/hooks";
import { LEGAL_VERSION } from "@/constants/config";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { useT } from "@/hooks/useT";

const palette = {
  background: "#16130E",
  surfaceContainer: "#231F1A",
  surfaceContainerLowest: "#110E09",
  surfaceContainerHigh: "#2D2924",
  surfaceVariant: "#38342E",
  text: "#E9E1D8",
  onSurfaceVariant: "#D5C4AE",
  outline: "#9D8F7A",
  primary: "#FFBB39",
  onPrimary: "#432C00",
  tertiary: "#61DE97",
  onTertiary: "#00391E",
  error: "#FFB4AB",
};

type Step = "PROFILE" | "WALLET_KEY" | "CONFIRM";

const STEPS: { id: Step; label: string }[] = [
  { id: "PROFILE", label: "Profile" },
  { id: "WALLET_KEY", label: "Wallet key" },
  { id: "CONFIRM", label: "Confirm" },
];

/** Shorten a did:key for display: did:key:z6Mk…Dsv8Y. */
function shortDid(did: string): string {
  if (did.length <= 24) return did;
  return `${did.slice(0, 12)}…${did.slice(-6)}`;
}

export default function RegisterScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { setAuth } = useAuthStore();
  const storedWalletAddress = useWalletStore((s) => s.address);
  const toast = useToast();

  const [step, setStep] = useState<Step>("PROFILE");
  const [did, setDid] = useState<string | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [keyCreated, setKeyCreated] = useState(false);
  const [creatingKey, setCreatingKey] = useState(false);
  const [copying, setCopying] = useState(false);
  const [loading, setLoading] = useState(false);

  const profileForm = useForm<RegisterProfileData>({
    resolver: zodResolver(registerProfileSchema),
    defaultValues: {
      name: "",
      email: "",
      username: "",
    },
    mode: "onChange",
  });

  function handleBack() {
    if (step === "CONFIRM") setStep("WALLET_KEY");
    else if (step === "WALLET_KEY") setStep("PROFILE");
    else router.back();
  }

  async function createWalletKey() {
    if (creatingKey || did) return;
    setCreatingKey(true);
    try {
      const data = profileForm.getValues();
      const key = await authService.walletKey({
        name: data.name,
        email: data.email,
        handle: data.username,
      });
      setDid(key.did);
      setKeyCreated(key.created);

      // The sign-in key is an Ed25519 DID; the on-chain wallet is a separate
      // PQ + EC key file. Create it here so the account starts with the same
      // wallet the Wallet screen and balance checks use. Web needs a wallet
      // password, so it creates the file from the Wallet screen instead.
      if (Platform.OS !== "web") {
        const wallet = useWalletStore.getState();
        if (!wallet.hasWallet) await wallet.createNew();
        setWalletAddress(useWalletStore.getState().address);
      }
    } catch (err) {
      Alert.alert(
        t("auth.walletKeyFailed", "Could not create the wallet key"),
        err instanceof Error ? err.message : t("common.unknownError", "Unknown error"),
      );
    } finally {
      setCreatingKey(false);
    }
  }

  async function copyDid() {
    if (!did) return;
    await Clipboard.setStringAsync(did);
    setCopying(true);
    toast.show(t("auth.walletKeyCopied", "Wallet key copied"), "success");
    setTimeout(() => setCopying(false), 2000);
  }

  async function finish() {
    const data = profileForm.getValues();
    setLoading(true);
    try {
      const { user, session } = await authService.register({
        name: data.name,
        email: data.email,
        username: data.username,
        keyIsNew: keyCreated,
      });
      useAuthStore.getState().setConsent(LEGAL_VERSION);
      setAuth(user, session);
      const profile = useProfileStore.getState();
      const pendingInvite = profile.pendingInviteCode;
      const pendingCampaign = profile.pendingCampaignId;
      if (pendingInvite) {
        profile.setPendingInviteCode(null);
        router.replace(`/join/${encodeURIComponent(pendingInvite)}` as never);
      } else if (pendingCampaign) {
        profile.setPendingCampaignId(null);
        router.replace(`/c/${encodeURIComponent(pendingCampaign)}` as never);
      } else {
        router.replace("/(tabs)");
      }
    } catch (err) {
      Alert.alert(
        t("auth.registrationFailed", "Registration failed"),
        err instanceof Error ? err.message : t("common.unknownError", "Unknown error"),
      );
    } finally {
      setLoading(false);
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <SafeAreaView
      className="flex-1"
      edges={["top", "left", "right"]}
      style={{ backgroundColor: palette.background }}
    >
      <View
        className="flex-row items-center justify-between px-5"
        style={{
          height: 64,
          borderBottomWidth: 1,
          borderBottomColor: "rgba(56, 52, 46, 0.4)",
        }}
      >
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.back", "Go back")}
            onPress={handleBack}
            hitSlop={10}
            className="w-10 h-10 -ml-1 rounded-lg items-center justify-center"
          >
            <ArrowLeft size={22} color={palette.text} />
          </Pressable>
          <View className="flex-row items-center" style={{ gap: 8 }}>
            <View
              className="items-center justify-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: palette.surfaceContainerHigh,
              }}
            >
              <ShieldCheck size={20} color={palette.primary} strokeWidth={2} />
            </View>
            <Text
              style={{
                color: palette.text,
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 17,
                letterSpacing: -0.2,
              }}
            ><T k="auto.d6d74f05d9">{"IDIF"}</T></Text>
          </View>
        </View>

        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Text
            style={{
              color: palette.onSurfaceVariant,
              fontSize: 12,
              fontFamily: "Inter_600SemiBold",
            }}
          >
            {t("auth.createAccount", "Create Account")}
          </Text>
          <LanguageSwitch />
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom + 24, 36),
          }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text
              style={{
                color: palette.text,
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 20,
              }}
            >
              {t("auth.createVault", "Create your IDIF wallet")}
            </Text>
          </View>

          {/* Stepper */}
          <View
            className="p-4 rounded-xl mb-5"
            style={{ backgroundColor: palette.surfaceContainer }}
          >
            <View className="flex-row items-start justify-between mb-3">
              {STEPS.map((s, index) => {
                const done = index < stepIndex;
                const active = index === stepIndex;
                return (
                  <React.Fragment key={s.id}>
                    {index > 0 ? (
                      <View
                        className="flex-1 h-0.5 mx-2 self-start mt-2.5 rounded-full"
                        style={{
                          backgroundColor: index <= stepIndex ? palette.primary : palette.surfaceVariant,
                        }}
                      />
                    ) : null}
                    <Pressable
                      onPress={() => (index < stepIndex ? setStep(s.id) : undefined)}
                      className="items-center"
                      style={{ gap: 4 }}
                      accessibilityRole="button"
                      accessibilityLabel={`${index + 1}. ${s.label}`}
                    >
                      <View className="flex-row items-center" style={{ gap: 6 }}>
                        <View
                          className="w-5 h-5 rounded-full items-center justify-center"
                          style={{
                            backgroundColor: done
                              ? palette.tertiary
                              : active
                                ? palette.primary
                                : palette.surfaceVariant,
                          }}
                        >
                          {done ? (
                            <Check size={12} color={palette.onTertiary} strokeWidth={3} />
                          ) : (
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: "700",
                                color: active ? palette.onPrimary : palette.onSurfaceVariant,
                              }}
                            >
                              {index + 1}
                            </Text>
                          )}
                        </View>
                        <Text
                          style={{
                            fontSize: 12,
                            fontFamily: "Inter_600SemiBold",
                            color: active ? palette.primary : palette.text,
                          }}
                        >
                          {index + 1}. {t(`auth.step.${s.id}`, s.label)}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 10,
                          color: done ? palette.tertiary : active ? palette.primary : palette.outline,
                        }}
                      >
                        {done
                          ? t("auth.stepDone", "Ready")
                          : active
                            ? t("auth.stepActive", "In progress")
                            : t("auth.stepPending", "Upcoming")}
                      </Text>
                    </Pressable>
                  </React.Fragment>
                );
              })}
            </View>
            <View
              className="w-full rounded-full overflow-hidden"
              style={{ height: 4, backgroundColor: palette.surfaceVariant }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${((stepIndex + 1) / STEPS.length) * 100}%`,
                  backgroundColor: palette.primary,
                }}
              />
            </View>
          </View>

          {/* STEP 1 — public profile */}
          {step === "PROFILE" && (
            <View
              className="rounded-xl p-4"
              style={{ backgroundColor: palette.surfaceContainer }}
            >
              <RegisterStepIdentity
                form={profileForm}
                onNext={() => setStep("WALLET_KEY")}
              />
            </View>
          )}

          {/* STEP 2 — wallet key */}
          {step === "WALLET_KEY" && (
            <View style={{ gap: 16 }}>
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer, gap: 14 }}
              >
                <View className="flex-row items-center" style={{ gap: 12 }}>
                  <View
                    className="items-center justify-center rounded-xl"
                    style={{
                      width: 44,
                      height: 44,
                      backgroundColor: palette.surfaceContainerHigh,
                    }}
                  >
                    <KeyRound size={22} color={palette.primary} />
                  </View>
                  <View className="flex-1">
                    <Text
                      style={{
                        color: palette.text,
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 16,
                      }}
                    >
                      {t("auth.walletKeyTitle", "Your wallet key")}
                    </Text>
                    <Text
                      style={{
                        color: palette.onSurfaceVariant,
                        fontSize: 11,
                        fontFamily: "Inter_400Regular",
                      }}
                    >
                      {t("auth.walletKeySubtitle", "Created on this device, never uploaded")}
                    </Text>
                  </View>
                </View>

                <Text
                  style={{
                    color: palette.onSurfaceVariant,
                    fontSize: 12,
                    lineHeight: 18,
                    fontFamily: "Inter_400Regular",
                  }}
                >
                  {t(
                    "auth.walletKeyBody",
                    "IDIF signs with a wallet key instead of an account password. The key is generated here, kept in this device's secure hardware, and unlocked with your fingerprint, face or device PIN when you publish or sign.",
                  )}
                </Text>

                <View
                  className="rounded-xl p-3"
                  style={{ backgroundColor: palette.surfaceContainerLowest, gap: 6 }}
                >
                  <Text
                    style={{
                      color: palette.outline,
                      fontSize: 10,
                      letterSpacing: 0.6,
                      fontFamily: "Inter_600SemiBold",
                    }}
                  >
                    {t("auth.signInKeyLabel", "SIGN-IN KEY (DID)")}
                  </Text>
                  <View className="flex-row items-center justify-between" style={{ gap: 10 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        color: did ? palette.text : palette.outline,
                        fontSize: 12,
                        fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
                      }}
                    >
                      {did ? shortDid(did) : t("auth.walletKeyNotCreated", "Not created yet")}
                    </Text>
                    <Pressable
                      onPress={copyDid}
                      disabled={!did}
                      accessibilityRole="button"
                      accessibilityLabel={t("auth.walletKeyCopy", "Copy wallet key")}
                      hitSlop={8}
                      style={{ opacity: did ? 1 : 0.4 }}
                    >
                      {copying ? (
                        <Check size={16} color={palette.tertiary} />
                      ) : (
                        <Copy size={16} color={palette.onSurfaceVariant} />
                      )}
                    </Pressable>
                  </View>
                </View>

                <View
                  className="rounded-xl p-3"
                  style={{ backgroundColor: palette.surfaceContainerLowest, gap: 6 }}
                >
                  <Text
                    style={{
                      color: palette.outline,
                      fontSize: 10,
                      letterSpacing: 0.6,
                      fontFamily: "Inter_600SemiBold",
                    }}
                  >
                    {t("auth.walletAddressLabel", "WALLET ADDRESS")}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: walletAddress ? palette.text : palette.outline,
                      fontSize: 12,
                      fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
                    }}
                  >
                    {walletAddress ??
                      storedWalletAddress ??
                      t(
                        "auth.walletAddressPending",
                        "Created with the wallet key; balances are checked on L0 and L1 order",
                      )}
                  </Text>
                </View>

                {!did ? (
                  <Pressable
                    onPress={createWalletKey}
                    disabled={creatingKey}
                    className="w-full h-12 rounded-xl flex-row items-center justify-center"
                    style={{
                      backgroundColor: palette.primary,
                      gap: 8,
                      opacity: creatingKey ? 0.7 : 1,
                    }}
                  >
                    {creatingKey ? (
                      <ActivityIndicator color={palette.onPrimary} />
                    ) : (
                      <KeyRound size={18} color={palette.onPrimary} />
                    )}
                    <Text
                      style={{
                        color: palette.onPrimary,
                        fontSize: 15,
                        fontFamily: "PlusJakartaSans_600SemiBold",
                      }}
                    >
                      {t("auth.walletKeyCreate", "Create wallet key")}
                    </Text>
                  </Pressable>
                ) : (
                  <View
                    className="flex-row items-center rounded-xl px-3 py-2.5"
                    style={{
                      backgroundColor: "rgba(97, 222, 151, 0.10)",
                      gap: 8,
                    }}
                  >
                    <Fingerprint size={16} color={palette.tertiary} />
                    <Text
                      style={{
                        flex: 1,
                        color: palette.tertiary,
                        fontSize: 11,
                        lineHeight: 16,
                        fontFamily: "Inter_600SemiBold",
                      }}
                    >
                      {t(
                        "auth.walletKeyReady",
                        "Key created. Publishing and signing unlock with your device credential.",
                      )}
                    </Text>
                  </View>
                )}
              </View>

              <Pressable
                onPress={() => setStep("CONFIRM")}
                disabled={!did}
                className="w-full h-12 rounded-xl flex-row items-center justify-center"
                style={{
                  backgroundColor: did ? palette.primary : palette.surfaceContainerHigh,
                  opacity: did ? 1 : 0.5,
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    color: palette.onPrimary,
                    fontSize: 15,
                    fontFamily: "PlusJakartaSans_600SemiBold",
                  }}
                >
                  {t("auth.walletKeyNext", "Continue to confirmation")}
                </Text>
                <ArrowRight size={18} color={palette.onPrimary} />
              </Pressable>
            </View>
          )}

          {/* STEP 3 — confirm */}
          {step === "CONFIRM" && (
            <View style={{ gap: 16 }}>
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer, gap: 12 }}
              >
                {[
                  {
                    label: t("auth.summaryName", "Name"),
                    value: profileForm.getValues("name"),
                  },
                  {
                    label: t("auth.summaryUsername", "Username"),
                    value: `@${profileForm.getValues("username")}`,
                  },
                  {
                    label: t("auth.summaryWalletKey", "Wallet key"),
                    value: did ? shortDid(did) : "—",
                  },
                ].map((row) => (
                  <View
                    key={row.label}
                    className="flex-row items-center justify-between"
                    style={{ gap: 12 }}
                  >
                    <Text style={{ color: palette.outline, fontSize: 12 }}>{row.label}</Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        flex: 1,
                        textAlign: "right",
                        color: palette.text,
                        fontSize: 13,
                        fontFamily: "Inter_600SemiBold",
                      }}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
                <View
                  style={{ height: 1, backgroundColor: palette.surfaceVariant }}
                />
                <Text
                  style={{
                    color: palette.onSurfaceVariant,
                    fontSize: 11,
                    lineHeight: 16,
                  }}
                >
                  {t(
                    "auth.summaryNote",
                    "Nothing is uploaded: the profile is written to the ledger with this key, and every later signature is approved on this device.",
                  )}
                </Text>
              </View>

              <Pressable
                onPress={finish}
                disabled={loading}
                className="w-full h-12 rounded-xl flex-row items-center justify-center"
                style={{
                  backgroundColor: palette.primary,
                  opacity: loading ? 0.7 : 1,
                  gap: 8,
                }}
              >
                {loading ? (
                  <ActivityIndicator color={palette.onPrimary} />
                ) : (
                  <ShieldCheck size={18} color={palette.onPrimary} />
                )}
                <Text
                  style={{
                    color: palette.onPrimary,
                    fontSize: 15,
                    fontFamily: "PlusJakartaSans_600SemiBold",
                  }}
                >
                  {t("auth.finishVault", "Complete & open IDIF")}
                </Text>
              </Pressable>

              <Pressable onPress={() => setStep("WALLET_KEY")} className="items-center py-1">
                <Text style={{ color: palette.onSurfaceVariant, fontSize: 12 }}>
                  {t("common.back", "Back")}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
