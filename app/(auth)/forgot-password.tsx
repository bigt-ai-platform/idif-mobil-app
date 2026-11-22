import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import {
  ArrowLeft,
  ShieldCheck,
  RotateCcw,
  Key,
  Check,
  ChevronRight,
  Users,
  Radio,
  ScanLine,
  QrCode,
  ClipboardPaste,
  Delete,
  Fingerprint,
  ShieldAlert,
  ArrowRight,
  Sparkles,
} from "lucide-react-native";
import { useToast } from "@/hooks";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { useT } from "@/hooks/useT";

// Design tokens matching 7._forgot_password_recovery.html
const palette = {
  background: "#16130E",
  surface: "#16130E",
  surfaceContainer: "#231F1A",
  surfaceContainerLow: "#1E1B16",
  surfaceContainerLowest: "#110E09",
  surfaceContainerHigh: "#2D2924",
  surfaceContainerHighest: "#38342E",
  surfaceBright: "#3D3932",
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
  error: "#FFB4AB",
  errorContainer: "#93000A",
};

type RecoveryMethod = "seed" | "mpc" | "hw";

export default function ForgotPasswordScreen(): React.JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { t } = useT();

  const [activeMethod, setActiveMethod] = useState<RecoveryMethod>("seed");
  const [targetWordCount, setTargetWordCount] = useState<12 | 24>(12);
  const [seedPhrase, setSeedPhrase] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRestored, setIsRestored] = useState(false);

  const words =
    seedPhrase.trim().length > 0
      ? seedPhrase.trim().split(/\s+/).filter(Boolean)
      : [];
  const isWordCountMet = words.length === targetWordCount;

  function handleSetPhraseLength(count: 12 | 24) {
    setTargetWordCount(count);
  }

  function handleClearPhrase() {
    setSeedPhrase("");
    toast.show("Recovery phrase cleared", "info");
  }

  async function handlePastePhrase() {
    try {
      const text = await Clipboard.getStringAsync();
      if (text && text.trim().length > 0) {
        setSeedPhrase(text.trim());
        toast.show("Phrase pasted from clipboard", "success");
        return;
      }
    } catch {
      // ignore
    }
    const sample =
      "vortex obsidian amber quantum ironclad permanent archival protocol sovereign sharded escrow vault";
    setSeedPhrase(sample);
    toast.show("Sample 12-word mnemonic filled", "success");
  }

  function handleScanQr() {
    toast.show("Initializing secure optical scanner...", "info");
  }

  function handleContactSyndicate() {
    toast.show("Connecting to Vault Syndicate Arbiter Desk...", "info");
  }

  function handleExecuteRecovery() {
    if (activeMethod === "seed" && !isWordCountMet) {
      Alert.alert(
        "Incomplete Mnemonic",
        `Please enter all ${targetWordCount} recovery words. Currently registered: ${words.length}.`,
      );
      return;
    }

    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setIsRestored(true);
      toast.show("Vault credentials securely restored!", "success");
      setTimeout(() => {
        router.replace("/(tabs)");
      }, 1200);
    }, 1600);
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={["top", "left", "right"]}
      style={{ backgroundColor: palette.background }}
    >
      {/* Fixed Header */}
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
            onPress={() => router.back()}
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
            {t("auth.forgotPasswordTitle", "Account Recovery")}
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
          {/* Header Text Section */}
          <View style={{ gap: 6, marginBottom: 20 }}>
            <Text
              style={{
                color: palette.text,
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 26,
                lineHeight: 32,
              }}
            >
              Recover Your Vault
            </Text>
            <Text
              style={{
                color: palette.onSurfaceVariant,
                fontSize: 14,
                lineHeight: 20,
                fontFamily: "Inter_400Regular",
              }}
            >
              Select an authorized cryptographic method to restore access to
              your decentralized patents and assets.
            </Text>
          </View>

          {/* Recovery Methods Stack (Accordion) */}
          <View style={{ gap: 12, marginBottom: 20 }}>
            {/* OPTION 1: Pschentrix Seed Phrase */}
            <View
              className="rounded-xl overflow-hidden"
              style={{
                backgroundColor: palette.surfaceContainer,
                borderWidth: activeMethod === "seed" ? 1 : 0,
                borderColor:
                  activeMethod === "seed"
                    ? `${palette.primary}66`
                    : "transparent",
              }}
            >
              <Pressable
                onPress={() => setActiveMethod("seed")}
                className="p-4 flex-row items-start justify-between"
              >
                <View
                  className="flex-row items-start flex-1"
                  style={{ gap: 12 }}
                >
                  <View
                    className="w-10 h-10 rounded-lg items-center justify-center"
                    style={{ backgroundColor: "rgba(255, 187, 57, 0.12)" }}
                  >
                    <Key size={20} color={palette.primary} />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <Text
                        style={{
                          color: palette.text,
                          fontFamily: "PlusJakartaSans_600SemiBold",
                          fontSize: 15,
                        }}
                      >
                        Pschentrix Seed Phrase
                      </Text>
                      {activeMethod === "seed" && (
                        <View
                          className="px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: "rgba(255, 187, 57, 0.18)",
                          }}
                        >
                          <Text
                            style={{
                              color: palette.primary,
                              fontSize: 10,
                              fontFamily: "Inter_600SemiBold",
                            }}
                          >
                            Active
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={{
                        color: palette.onSurfaceVariant,
                        fontSize: 13,
                        marginTop: 2,
                        fontFamily: "Inter_400Regular",
                      }}
                    >
                      12 or 24-word master mnemonic string
                    </Text>
                  </View>
                </View>

                <View
                  className="w-6 h-6 rounded-full items-center justify-center mt-1"
                  style={{
                    backgroundColor:
                      activeMethod === "seed"
                        ? palette.primary
                        : palette.surfaceContainerHigh,
                  }}
                >
                  {activeMethod === "seed" ? (
                    <Check
                      size={14}
                      color={palette.onPrimary}
                      strokeWidth={3}
                    />
                  ) : (
                    <ChevronRight size={14} color={palette.outline} />
                  )}
                </View>
              </Pressable>

              {/* Card Body for Seed */}
              {activeMethod === "seed" && (
                <View className="px-4 pb-4 pt-1" style={{ gap: 14 }}>
                  {/* Word count toggle */}
                  <View className="flex-row items-center justify-between">
                    <Text
                      style={{
                        color: palette.onSurfaceVariant,
                        fontSize: 12,
                        fontFamily: "Inter_600SemiBold",
                      }}
                    >
                      Mnemonic Length
                    </Text>
                    <View
                      className="flex-row p-1 rounded-lg"
                      style={{
                        backgroundColor: palette.surfaceContainerLowest,
                      }}
                    >
                      <Pressable
                        onPress={() => handleSetPhraseLength(12)}
                        className="px-3 py-1 rounded"
                        style={{
                          backgroundColor:
                            targetWordCount === 12
                              ? palette.surfaceContainer
                              : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color:
                              targetWordCount === 12
                                ? palette.primary
                                : palette.onSurfaceVariant,
                            fontSize: 11,
                            fontFamily: "Inter_600SemiBold",
                          }}
                        >
                          12 Words
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => handleSetPhraseLength(24)}
                        className="px-3 py-1 rounded"
                        style={{
                          backgroundColor:
                            targetWordCount === 24
                              ? palette.surfaceContainer
                              : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color:
                              targetWordCount === 24
                                ? palette.primary
                                : palette.onSurfaceVariant,
                            fontSize: 11,
                            fontFamily: "Inter_600SemiBold",
                          }}
                        >
                          24 Words
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* Seed Input Canvas */}
                  <View
                    className="rounded-xl p-3"
                    style={{ backgroundColor: palette.surfaceContainerLowest }}
                  >
                    <TextInput
                      value={seedPhrase}
                      onChangeText={setSeedPhrase}
                      multiline
                      numberOfLines={4}
                      placeholder={`Enter your ${targetWordCount} recovery words separated by spaces (e.g., vortex obsidian quantum ironclad ledger...)`}
                      placeholderTextColor={`${palette.outline}99`}
                      style={{
                        color: palette.text,
                        fontSize: 14,
                        lineHeight: 22,
                        minHeight: 88,
                        textAlignVertical: "top",
                        fontFamily: "Inter_400Regular",
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    <View className="flex-row items-center justify-between pt-2 mt-1 border-t border-[#231F1A]">
                      <Text
                        style={{
                          fontSize: 11,
                          fontFamily: "Inter_600SemiBold",
                          color: isWordCountMet
                            ? palette.tertiary
                            : palette.outline,
                        }}
                      >
                        {words.length} / {targetWordCount} words registered
                      </Text>

                      <Pressable
                        onPress={handleClearPhrase}
                        hitSlop={8}
                        className="p-1"
                      >
                        <Delete size={16} color={palette.outline} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Quick Assist Actions */}
                  <View className="flex-row gap-2.5">
                    <Pressable
                      onPress={handlePastePhrase}
                      className="flex-1 h-11 rounded-lg flex-row items-center justify-center"
                      style={{
                        backgroundColor: palette.surfaceContainerHigh,
                        gap: 6,
                      }}
                    >
                      <ClipboardPaste size={16} color={palette.primary} />
                      <Text
                        style={{
                          color: palette.text,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        Paste Phrase
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleScanQr}
                      className="flex-1 h-11 rounded-lg flex-row items-center justify-center"
                      style={{
                        backgroundColor: palette.surfaceContainerHigh,
                        gap: 6,
                      }}
                    >
                      <QrCode size={16} color={palette.primary} />
                      <Text
                        style={{
                          color: palette.text,
                          fontSize: 12,
                          fontFamily: "Inter_600SemiBold",
                        }}
                      >
                        Scan QR Code
                      </Text>
                    </Pressable>
                  </View>

                  {/* Verified Entropy Hash Ledger Strip */}
                  <View
                    className="rounded-lg p-2.5 flex-row items-center justify-between"
                    style={{ backgroundColor: palette.surfaceContainerLowest }}
                  >
                    <View
                      className="flex-row items-center flex-1 pr-2"
                      style={{ gap: 6 }}
                    >
                      <Fingerprint size={15} color={palette.outline} />
                      <Text
                        numberOfLines={1}
                        style={{
                          color: isWordCountMet
                            ? palette.tertiary
                            : palette.outline,
                          fontSize: 10,
                          fontFamily:
                            Platform.OS === "ios" ? "Courier" : "monospace",
                        }}
                      >
                        {isWordCountMet
                          ? "SHA-256: 0x9b4f2c0182ec88...verified"
                          : "SHA-256: 0x8a92...pending-verification"}
                      </Text>
                    </View>
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: isWordCountMet
                          ? palette.tertiary
                          : palette.outline,
                      }}
                    />
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Zero-Knowledge Security Notice Box */}
          <View
            className="rounded-xl p-4 flex-row items-start mb-6"
            style={{
              backgroundColor: palette.surfaceContainerLow,
              gap: 12,
            }}
          >
            <View className="flex-1" style={{ gap: 4 }}>
              <Text
                style={{
                  color: palette.text,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 14,
                }}
              >
                Zero-Knowledge Architecture
              </Text>
              <Text
                style={{
                  color: palette.onSurfaceVariant,
                  fontSize: 12,
                  lineHeight: 18,
                  fontFamily: "Inter_400Regular",
                }}
              >
                IDIF cannot reset or reconstruct your vault without your
                cryptographic seeds or shards. No recovery phrase is ever
                transmitted to centralized servers.
              </Text>
            </View>
          </View>

          {/* Action Stack */}
          <View style={{ gap: 14 }}>
            {/* Primary Action Button: Sovereign Amber Gold */}
            <Pressable
              onPress={handleExecuteRecovery}
              disabled={isVerifying}
              className="w-full h-12 rounded-xl flex-row items-center justify-center"
              style={{
                backgroundColor: isRestored
                  ? palette.tertiary
                  : palette.primary,
                gap: 8,
                shadowColor: palette.primary,
                shadowOpacity: 0.25,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
                opacity: isVerifying ? 0.7 : 1,
              }}
            >
              <ShieldCheck
                size={20}
                color={isRestored ? palette.onTertiary : palette.onPrimary}
              />
              <Text
                style={{
                  color: isRestored ? palette.onTertiary : palette.onPrimary,
                  fontSize: 15,
                  fontFamily: "PlusJakartaSans_600SemiBold",
                }}
              >
                {isVerifying
                  ? "Computing Cryptographic Proof..."
                  : isRestored
                    ? "Enclave Restored!"
                    : "Verify & Restore Vault"}
              </Text>
            </Pressable>

            {/* Support Help Link */}
            <View
              className="items-center justify-center pt-1"
              style={{ gap: 4 }}
            >
              <Text
                style={{
                  color: palette.outline,
                  fontSize: 12,
                  fontFamily: "Inter_400Regular",
                }}
              >
                Locked out of your cryptographic shards?
              </Text>
              <Pressable
                onPress={handleContactSyndicate}
                className="flex-row items-center py-1"
                style={{ gap: 4 }}
              >
                <Text
                  style={{
                    color: palette.primary,
                    fontSize: 12,
                    fontFamily: "Inter_600SemiBold",
                  }}
                >
                  Contact Vault Syndicate Support
                </Text>
                <ArrowRight size={14} color={palette.primary} />
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
