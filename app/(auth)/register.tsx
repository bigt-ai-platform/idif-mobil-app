import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Clipboard from "expo-clipboard";
import {
  ArrowLeft,
  ShieldCheck,
  Check,
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  Lock,
  Key,
  KeyRound,
  ShieldAlert,
  TriangleAlert,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Fingerprint,
} from "lucide-react-native";

import {
  RegisterStepIdentity,
  RegisterStepConfirm,
  type RegisterIdentityData,
  type RegisterSecurityData,
} from "@/components/features/auth";
import { registerIdentitySchema, registerSecuritySchema } from "@/schemas/auth";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import { generateMnemonic } from "@/utils/crypto";
import { useToast } from "@/hooks";
import { LEGAL_VERSION } from "@/constants/config";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { useT } from "@/hooks/useT";

// Design Palette matching 6._create_account_link_pschentrix_id.html
const palette = {
  background: "#16130E",
  surface: "#16130E",
  surfaceContainer: "#231F1A",
  surfaceContainerLow: "#1E1B16",
  surfaceContainerLowest: "#110E09",
  surfaceContainerHigh: "#2D2924",
  surfaceContainerHighest: "#38342E",
  surfaceBright: "#3D3932",
  surfaceVariant: "#38342E",
  text: "#E9E1D8",
  onSurfaceVariant: "#D5C4AE",
  outline: "#9D8F7A",
  outlineVariant: "#504534",
  primary: "#FFBB39",
  primaryContainer: "#E0A01B",
  onPrimary: "#432C00",
  tertiary: "#61DE97",
  onTertiary: "#00391E",
  secondary: "#FFB59E",
  secondaryContainer: "#FE581B",
  error: "#FFB4AB",
};

type Step = "IDENTITY" | "SECURITY" | "CONFIRM";

export default function RegisterScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { setAuth } = useAuthStore();
  const toast = useToast();

  const [step, setStep] = useState<Step>("IDENTITY");
  const [mnemonicWords, setMnemonicWords] = useState<string[]>(() =>
    generateMnemonic(),
  );
  const [isPhraseHidden, setIsPhraseHidden] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [pinVisible, setPinVisible] = useState(false);
  const [hasBackedUp, setHasBackedUp] = useState(true);
  const [loading, setLoading] = useState(false);

  // Identity Form
  const identityForm = useForm<RegisterIdentityData>({
    resolver: zodResolver(registerIdentitySchema),
    defaultValues: {
      name: "Aurora Solitude",
      email: "aurora@pschentrix.id",
      pschentrixId: "aurora.solitude",
    },
    mode: "onChange",
  });

  // Security Form
  const securityForm = useForm<RegisterSecurityData>({
    resolver: zodResolver(registerSecuritySchema),
    defaultValues: {
      password: "Password@123",
      confirmPassword: "Password@123",
      pin: "938201",
    },
    mode: "onChange",
  });

  const {
    control: securityControl,
    handleSubmit: handleSecuritySubmit,
    watch: watchSecurity,
    formState: { errors: securityErrors },
  } = securityForm;

  const pschentrixHandle =
    identityForm.watch("pschentrixId") || "aurora.solitude";

  function handleBack() {
    if (step === "CONFIRM") {
      setStep("SECURITY");
    } else if (step === "SECURITY") {
      setStep("IDENTITY");
    } else {
      router.back();
    }
  }

  function handleNextIdentity() {
    setStep("SECURITY");
  }

  function handleNextSecurity() {
    if (!hasBackedUp) {
      Alert.alert(
        "Backup Required",
        "Please confirm you have saved and securely backed up your 12-word recovery phrase.",
      );
      return;
    }
    setStep("CONFIRM");
  }

  async function handleFinalSubmit() {
    const idData = identityForm.getValues();
    const secData = securityForm.getValues();

    setLoading(true);
    try {
      const { user, session } = await authService.register({
        name: idData.name || "Sovereign User",
        email: idData.email || `${idData.pschentrixId}@pschentrix.id`,
        pschentrixId: idData.pschentrixId,
        password: secData.password,
      });
      useAuthStore.getState().setConsent(LEGAL_VERSION);
      setAuth(user, session);
      router.replace("/(tabs)");
    } catch (err) {
      Alert.alert(
        "Registration Failed",
        err instanceof Error ? err.message : "Unknown error",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyPhrase() {
    await Clipboard.setStringAsync(mnemonicWords.join(" "));
    setIsCopied(true);
    toast.show("Recovery phrase copied to clipboard!", "success");
    setTimeout(() => setIsCopied(false), 2000);
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={["top", "left", "right"]}
      style={{ backgroundColor: palette.background }}
    >
      {/* Top App Header */}
      <View
        className="flex-row items-center justify-between px-5"
        style={{
          height: 64,
          backgroundColor: "rgba(22, 19, 14, 0.95)",
          borderBottomWidth: 1,
          borderBottomColor: "rgba(56, 52, 46, 0.4)",
        }}
      >
        <View className="flex-row items-center" style={{ gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={handleBack}
            hitSlop={10}
            className="w-10 h-10 -ml-1 rounded-lg items-center justify-center"
            style={{ backgroundColor: "transparent" }}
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
            >
              IDIF
            </Text>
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
          {/* Sub-Nav & Screen Intent Header */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center" style={{ gap: 8 }}>
              <Text
                style={{
                  color: palette.text,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 20,
                }}
              >
                Create IDIF Vault
              </Text>
            </View>
          </View>

          {/* Stepper Navigation Module */}
          <View
            className="p-4 rounded-xl mb-5"
            style={{ backgroundColor: palette.surfaceContainer }}
          >
            <View className="flex-row items-start justify-between mb-3">
              {/* Step 1: Identity */}
              <Pressable
                onPress={() => setStep("IDENTITY")}
                className="items-start"
                style={{ gap: 4 }}
              >
                <View className="flex-row items-center" style={{ gap: 6 }}>
                  <View
                    className="w-5 h-5 rounded-full items-center justify-center"
                    style={{
                      backgroundColor:
                        step === "SECURITY" || step === "CONFIRM"
                          ? palette.tertiary
                          : palette.primary,
                    }}
                  >
                    {step === "SECURITY" || step === "CONFIRM" ? (
                      <Check
                        size={12}
                        color={palette.onTertiary}
                        strokeWidth={3}
                      />
                    ) : (
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color: palette.onPrimary,
                        }}
                      >
                        1
                      </Text>
                    )}
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: "Inter_600SemiBold",
                      color:
                        step === "IDENTITY" ? palette.primary : palette.text,
                    }}
                  >
                    1. Identity
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 10,
                    color:
                      step === "SECURITY" || step === "CONFIRM"
                        ? palette.tertiary
                        : palette.primary,
                  }}
                >
                  {step === "IDENTITY" ? "In Progress" : "Verified"}
                </Text>
              </Pressable>

              {/* Divider Line 1 */}
              <View
                className="flex-1 h-0.5 mx-2 self-start mt-2.5 rounded-full"
                style={{
                  backgroundColor:
                    step === "SECURITY" || step === "CONFIRM"
                      ? palette.primary
                      : palette.surfaceVariant,
                }}
              />

              {/* Step 2: Security */}
              <Pressable
                onPress={() => setStep("SECURITY")}
                className="items-center"
                style={{ gap: 4 }}
              >
                <View className="flex-row items-center" style={{ gap: 6 }}>
                  <View
                    className="w-5 h-5 rounded-full items-center justify-center"
                    style={{
                      backgroundColor:
                        step === "SECURITY"
                          ? palette.primary
                          : step === "CONFIRM"
                            ? palette.tertiary
                            : palette.surfaceVariant,
                    }}
                  >
                    {step === "CONFIRM" ? (
                      <Check
                        size={12}
                        color={palette.onTertiary}
                        strokeWidth={3}
                      />
                    ) : (
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: "700",
                          color:
                            step === "SECURITY"
                              ? palette.onPrimary
                              : palette.onSurfaceVariant,
                        }}
                      >
                        2
                      </Text>
                    )}
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: "Inter_600SemiBold",
                      color:
                        step === "SECURITY"
                          ? palette.primary
                          : step === "CONFIRM"
                            ? palette.text
                            : palette.onSurfaceVariant,
                    }}
                  >
                    Security
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: step === "SECURITY" ? "600" : "400",
                    color:
                      step === "SECURITY"
                        ? palette.primary
                        : step === "CONFIRM"
                          ? palette.tertiary
                          : palette.outline,
                  }}
                >
                  {step === "SECURITY"
                    ? "In Progress"
                    : step === "CONFIRM"
                      ? "Configured"
                      : "Upcoming"}
                </Text>
              </Pressable>

              {/* Divider Line 2 */}
              <View
                className="flex-1 h-0.5 mx-2 self-start mt-2.5 rounded-full"
                style={{
                  backgroundColor:
                    step === "CONFIRM"
                      ? palette.primary
                      : palette.surfaceVariant,
                }}
              />

              {/* Step 3: Confirm */}
              <Pressable
                onPress={() => setStep("CONFIRM")}
                className="items-end"
                style={{ gap: 4 }}
              >
                <View className="flex-row items-center" style={{ gap: 6 }}>
                  <View
                    className="w-5 h-5 rounded-full items-center justify-center"
                    style={{
                      backgroundColor:
                        step === "CONFIRM"
                          ? palette.primary
                          : palette.surfaceVariant,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: "700",
                        color:
                          step === "CONFIRM"
                            ? palette.onPrimary
                            : palette.onSurfaceVariant,
                      }}
                    >
                      3
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontFamily: "Inter_600SemiBold",
                      color:
                        step === "CONFIRM"
                          ? palette.primary
                          : palette.onSurfaceVariant,
                    }}
                  >
                    Confirm
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 10,
                    color:
                      step === "CONFIRM" ? palette.primary : palette.outline,
                  }}
                >
                  {step === "CONFIRM" ? "In Progress" : "Upcoming"}
                </Text>
              </Pressable>
            </View>

            {/* Segmented Bar Meter */}
            <View
              className="w-full h-1.5 rounded-full overflow-hidden"
              style={{ backgroundColor: palette.surfaceContainerLowest }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width:
                    step === "IDENTITY"
                      ? "33.3%"
                      : step === "SECURITY"
                        ? "66.6%"
                        : "100%",
                  backgroundColor: palette.primary,
                }}
              />
            </View>
          </View>

          {/* STEP 1: IDENTITY VIEW */}
          {step === "IDENTITY" && (
            <View style={{ gap: 16 }}>
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer }}
              >
                <RegisterStepIdentity
                  form={identityForm}
                  onNext={handleNextIdentity}
                />
              </View>
            </View>
          )}

          {/* STEP 2: SECURITY VIEW (Direct exact match to 6._create_account_link_pschentrix_id.html) */}
          {step === "SECURITY" && (
            <View style={{ gap: 16 }}>
              {/* Section 1: Linked Sovereign Identity */}
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer, gap: 16 }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center" style={{ gap: 12 }}>
                    <View>
                      <Text
                        style={{
                          color: palette.text,
                          fontFamily: "PlusJakartaSans_600SemiBold",
                          fontSize: 16,
                        }}
                      >
                        Pschentrix Sovereign ID
                      </Text>
                      <Text
                        style={{
                          color: palette.onSurfaceVariant,
                          fontSize: 11,
                          fontFamily: "Inter_400Regular",
                        }}
                      >
                        Bound to decentralized ledger protocol
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Form Inputs Grid */}
                <View style={{ gap: 14 }}>
                  {/* Universal Pschentrix Handle */}
                  <View>
                    <Text
                      style={{
                        color: palette.onSurfaceVariant,
                        fontSize: 12,
                        fontFamily: "Inter_600SemiBold",
                        marginBottom: 6,
                      }}
                    >
                      Universal Pschentrix Handle
                    </Text>
                    <Controller
                      control={identityForm.control}
                      name="pschentrixId"
                      render={({ field: { value, onChange } }) => (
                        <View className="relative flex-row items-center">
                          <Text
                            style={{
                              position: "absolute",
                              left: 14,
                              zIndex: 1,
                              color: palette.onSurfaceVariant,
                              fontSize: 14,
                              fontFamily: "Inter_600SemiBold",
                            }}
                          >
                            @
                          </Text>
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            placeholder="yourname.id"
                            placeholderTextColor={palette.outline}
                            className="w-full text-base rounded-xl"
                            style={{
                              height: 48,
                              backgroundColor: palette.surfaceContainerLowest,
                              color: palette.text,
                              paddingLeft: 32,
                              paddingRight: 40,
                              fontFamily: "Inter_400Regular",
                            }}
                            autoCapitalize="none"
                          />
                          <View
                            style={{
                              position: "absolute",
                              right: 14,
                              zIndex: 1,
                            }}
                          >
                            <CheckCircle2 size={18} color={palette.tertiary} />
                          </View>
                        </View>
                      )}
                    />
                  </View>

                  {/* Secure Enclave Master PIN */}
                  <View>
                    <View className="flex-row items-center justify-between mb-1.5">
                      <Text
                        style={{
                          color: palette.onSurfaceVariant,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        Secure Enclave Master PIN
                      </Text>
                      <Text
                        style={{
                          color: palette.outline,
                          fontSize: 10,
                          fontFamily: "Inter_400Regular",
                        }}
                      >
                        6-digit alphanumeric
                      </Text>
                    </View>

                    <Controller
                      control={securityControl}
                      name="pin"
                      render={({ field: { value, onChange } }) => (
                        <View className="relative flex-row items-center">
                          <View
                            style={{
                              position: "absolute",
                              left: 14,
                              zIndex: 1,
                            }}
                          >
                            <KeyRound
                              size={18}
                              color={palette.onSurfaceVariant}
                            />
                          </View>
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            placeholder="••••••"
                            placeholderTextColor={palette.outline}
                            secureTextEntry={!pinVisible}
                            keyboardType="number-pad"
                            maxLength={6}
                            className="w-full text-base rounded-xl"
                            style={{
                              height: 48,
                              backgroundColor: palette.surfaceContainerLowest,
                              color: palette.text,
                              paddingLeft: 42,
                              paddingRight: 42,
                              letterSpacing: 6,
                              fontFamily: "Inter_400Regular",
                            }}
                          />
                          <Pressable
                            onPress={() => setPinVisible(!pinVisible)}
                            hitSlop={10}
                            style={{
                              position: "absolute",
                              right: 14,
                              zIndex: 1,
                            }}
                          >
                            {pinVisible ? (
                              <EyeOff
                                size={18}
                                color={palette.onSurfaceVariant}
                              />
                            ) : (
                              <Eye size={18} color={palette.onSurfaceVariant} />
                            )}
                          </Pressable>
                        </View>
                      )}
                    />
                    {securityErrors.pin && (
                      <Text
                        style={{
                          color: palette.error,
                          fontSize: 11,
                          marginTop: 4,
                          marginLeft: 4,
                        }}
                      >
                        {securityErrors.pin.message}
                      </Text>
                    )}
                  </View>

                  {/* Master Password Input */}
                  <View>
                    <View className="flex-row items-center justify-between mb-1.5">
                      <Text
                        style={{
                          color: palette.onSurfaceVariant,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        Master Vault Password
                      </Text>
                      <Text
                        style={{
                          color: palette.outline,
                          fontSize: 10,
                          fontFamily: "Inter_400Regular",
                        }}
                      >
                        Min. 8 characters
                      </Text>
                    </View>
                    <Controller
                      control={securityControl}
                      name="password"
                      render={({ field: { value, onChange } }) => (
                        <View className="relative flex-row items-center">
                          <View
                            style={{
                              position: "absolute",
                              left: 14,
                              zIndex: 1,
                            }}
                          >
                            <Lock size={18} color={palette.onSurfaceVariant} />
                          </View>
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            placeholder="••••••••"
                            placeholderTextColor={palette.outline}
                            secureTextEntry={!pinVisible}
                            className="w-full text-base rounded-xl"
                            style={{
                              height: 48,
                              backgroundColor: palette.surfaceContainerLowest,
                              color: palette.text,
                              paddingLeft: 42,
                              paddingRight: 42,
                              fontFamily: "Inter_400Regular",
                            }}
                          />
                        </View>
                      )}
                    />
                  </View>
                </View>
              </View>

              {/* Section 2: Vault Seed Recovery Phrase */}
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer, gap: 16 }}
              >
                {/* Warning Alert Banner */}
                <View
                  className="rounded-lg p-3 flex-row items-start"
                  style={{
                    backgroundColor: "rgba(254, 88, 27, 0.12)",
                    gap: 12,
                  }}
                >
                  <TriangleAlert
                    size={20}
                    color={palette.secondary}
                    style={{ marginTop: 2 }}
                  />
                  <View className="flex-1" style={{ gap: 2 }}>
                    <Text
                      style={{
                        color: palette.secondary,
                        fontSize: 12,
                        fontFamily: "Inter_600SemiBold",
                      }}
                    >
                      Sovereign 12-Word Recovery Key
                    </Text>
                    <Text
                      style={{
                        color: palette.onSurfaceVariant,
                        fontSize: 12,
                        lineHeight: 18,
                        fontFamily: "Inter_400Regular",
                      }}
                    >
                      Write down these words in order. IDIF never stores your
                      private keys or seed phrase on central servers.
                    </Text>
                  </View>
                </View>

                {/* Controls Row: Copy & Reveal */}
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center" style={{ gap: 6 }}>
                    <RotateCcw size={18} color={palette.primary} />
                    <Text
                      style={{
                        color: palette.text,
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 12,
                      }}
                    >
                      Enclave Mnemonic Seed
                    </Text>
                  </View>

                  <View className="flex-row items-center" style={{ gap: 8 }}>
                    {/* Mask/Unmask Toggle */}
                    <Pressable
                      onPress={() => setIsPhraseHidden(!isPhraseHidden)}
                      className="flex-row items-center px-2.5 rounded-lg"
                      style={{
                        height: 32,
                        backgroundColor: palette.surfaceContainerHigh,
                        gap: 6,
                      }}
                    >
                      {isPhraseHidden ? (
                        <Eye size={15} color={palette.onSurfaceVariant} />
                      ) : (
                        <EyeOff size={15} color={palette.onSurfaceVariant} />
                      )}
                      <Text
                        style={{
                          color: palette.onSurfaceVariant,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        {isPhraseHidden ? "Show" : "Hide"}
                      </Text>
                    </Pressable>

                    {/* Copy Phrase */}
                    <Pressable
                      onPress={handleCopyPhrase}
                      className="flex-row items-center px-2.5 rounded-lg"
                      style={{
                        height: 32,
                        backgroundColor: palette.surfaceContainerHigh,
                        gap: 6,
                      }}
                    >
                      {isCopied ? (
                        <Check size={15} color={palette.tertiary} />
                      ) : (
                        <Copy size={15} color={palette.onSurfaceVariant} />
                      )}
                      <Text
                        style={{
                          color: isCopied
                            ? palette.tertiary
                            : palette.onSurfaceVariant,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        {isCopied ? "Copied" : "Copy"}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* 12-Word Seed Grid (3 Columns) */}
                <View
                  className="rounded-xl p-2.5"
                  style={{
                    backgroundColor: palette.surfaceContainerLowest,
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    rowGap: 8,
                  }}
                >
                  {mnemonicWords.map((word, idx) => (
                    <View
                      key={idx}
                      className="flex-row items-center rounded-lg px-2"
                      style={{
                        width: "31.5%",
                        height: 38,
                        backgroundColor: palette.surfaceContainerHigh,
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          color: palette.outline,
                          fontFamily: "Inter_600SemiBold",
                          width: 16,
                        }}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{
                          flex: 1,
                          fontSize: 13,
                          color: palette.text,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        {isPhraseHidden ? "••••••" : word}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Verification Micro-hash strip */}
                <View
                  className="flex-row items-center justify-between px-3 py-2 rounded-lg"
                  style={{ backgroundColor: palette.surfaceContainerLowest }}
                >
                  <Text
                    style={{
                      color: palette.outline,
                      fontSize: 10,
                      fontFamily: "Inter_600SemiBold",
                      letterSpacing: 0.5,
                    }}
                  >
                    ED25519 FINGERPRINT
                  </Text>
                  <Text
                    style={{
                      color: palette.primary,
                      fontSize: 11,
                      fontFamily:
                        Platform.OS === "ios" ? "Courier" : "monospace",
                      letterSpacing: 0.2,
                    }}
                  >
                    8f2c •••• 440e •••• e321
                  </Text>
                </View>

                {/* Confirmation Checkbox */}
                <Pressable
                  onPress={() => setHasBackedUp(!hasBackedUp)}
                  className="flex-row items-start pt-1"
                  style={{ gap: 10 }}
                >
                  <View
                    className="w-5 h-5 rounded items-center justify-center mt-0.5"
                    style={{
                      backgroundColor: hasBackedUp
                        ? palette.primary
                        : palette.surfaceContainerHigh,
                    }}
                  >
                    {hasBackedUp && (
                      <Check
                        size={14}
                        color={palette.onPrimary}
                        strokeWidth={3}
                      />
                    )}
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      color: palette.text,
                      fontSize: 13,
                      lineHeight: 18,
                      fontFamily: "Inter_400Regular",
                    }}
                  >
                    I have saved and securely backed up my 12-word recovery
                    phrase in an offline location.
                  </Text>
                </Pressable>
              </View>

              {/* Actions & Cryptographic Assurance */}
              <View style={{ gap: 10, paddingTop: 4 }}>
                <Pressable
                  onPress={handleSecuritySubmit(handleNextSecurity)}
                  disabled={!hasBackedUp}
                  className="w-full h-12 rounded-xl flex-row items-center justify-center"
                  style={{
                    backgroundColor: hasBackedUp
                      ? palette.primary
                      : palette.surfaceContainerHigh,
                    opacity: hasBackedUp ? 1 : 0.5,
                    gap: 8,
                    shadowColor: palette.primary,
                    shadowOpacity: 0.25,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 4,
                  }}
                >
                  <Text
                    style={{
                      color: palette.onPrimary,
                      fontSize: 15,
                      fontFamily: "PlusJakartaSans_600SemiBold",
                    }}
                  >
                    Continue to Step 3: Confirmation
                  </Text>
                  <ArrowRight size={18} color={palette.onPrimary} />
                </Pressable>

                <View
                  className="flex-row items-center justify-center py-1"
                  style={{ gap: 6 }}
                >
                  <ShieldCheck size={14} color={palette.onSurfaceVariant} />
                  <Text
                    style={{
                      color: palette.onSurfaceVariant,
                      fontSize: 11,
                      fontFamily: "Inter_400Regular",
                    }}
                  >
                    Protected by client-side zk-SNARK key derivation
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* STEP 3: CONFIRM VIEW */}
          {step === "CONFIRM" && (
            <View style={{ gap: 16 }}>
              <View
                className="rounded-xl p-4"
                style={{ backgroundColor: palette.surfaceContainer }}
              >
                <RegisterStepConfirm
                  phrase={mnemonicWords}
                  onSubmit={handleFinalSubmit}
                  onBack={() => setStep("SECURITY")}
                  loading={loading}
                  submitLabel="Complete & Initialize Vault"
                />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
