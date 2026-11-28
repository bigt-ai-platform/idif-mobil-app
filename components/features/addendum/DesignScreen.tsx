import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Search,
  LockKeyhole,
  ShieldCheck,
  Share2,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import QRCode from "react-native-qrcode-svg";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useNow } from "@/hooks/useNow";

import {
  Card,
  Chip,
  StatusBadge,
  Button,
  ChainStatusBadge,
} from "@/components/ui";
import { useLedgerStore } from "@/store/ledgerStore";
import { chainService } from "@/services/chainService";
import { taskService, type BoardTask } from "@/services/taskService";
import { chainTransactionStatus } from "@/services/backend/api";
import { isBackendLive } from "@/services/backend/config";
import { settlementService } from "@/services/settlementService";
import { walletService } from "@/services/walletService";
import { useAuthStore } from "@/store/authStore";
import { useIdifState } from "@/hooks/useIdifState";
import { useToast } from "@/hooks";
import { seedDids } from "@/data/seedLedger";
import { PERSON_DIRECTORY } from "@/utils/search";
import { PlanScreenBlock } from "./PlanScreenBlock";
import type { TeamRole } from "@/types/records";

// Core theme palette matching tailwind.config.js
const colors = {
  background: "#14110C",
  surface: "#25211B",
  surfaceVariant: "#2A251F",
  border: "#35302A",
  primary: "#E0A01B",
  primaryPressed: "#B97F0F",
  text: "#FFFFFF",
  muted: "#A39B8F",
  onSurfaceVariant: "#D5C4AE",
  success: "#3DBE7A",
  danger: "#E0414B",
};

export type ScreenKind =
  | "people"
  | "projects"
  | "tasks"
  | "messages"
  | "worklog"
  | "campaign"
  | "investments"
  | "search"
  | "billing"
  | "verification"
  | "notifications"
  | "settings"
  | "invite"
  | "application";

/* -------------------------------------------------------------------------- */
/*                                Header Bar                                  */
/* -------------------------------------------------------------------------- */
export function Header({
  title,
  subtitle,
  onBack,
  rightElement,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}) {
  const router = useRouter();
  const params = useLocalSearchParams<{
    returnTo?: string;
    projectId?: string;
  }>();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (params.returnTo) {
      router.replace(params.returnTo as never);
    } else if (params.projectId) {
      router.replace(`/(tabs)/projects/${params.projectId}` as never);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/projects" as never);
    }
  };

  return (
    <View style={{ marginBottom: 20 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <TouchableOpacity
          accessibilityLabel="Go back"
          onPress={handleBack}
          activeOpacity={0.7}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronLeft size={20} color={colors.primary} />
        </TouchableOpacity>

        {rightElement ? <View>{rightElement}</View> : null}
      </View>

      <View style={{ marginTop: 12 }}>
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 24,
            lineHeight: 32,
            color: colors.text,
            letterSpacing: -0.3,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 14,
              lineHeight: 20,
              color: colors.muted,
              marginTop: 4,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Campaign Screen                                 */
/* -------------------------------------------------------------------------- */
export function CampaignScreen() {
  const [model, setModel] = useState("Reward");
  const [anonymous, setAnonymous] = useState(false);
  const [amount, setAmount] = useState("500");
  const [step, setStep] = useState<
    "campaign" | "payment" | "reference" | "result"
  >("campaign");
  const [reference, setReference] = useState("");
  const [simulatedWallet, setSimulatedWallet] = useState<{
    txRef: string;
    payment: { address: string; token: string; amount: number; memo: string };
  } | null>(null);
  const [verificationMessage, setVerificationMessage] = useState("");
  const [tab, setTab] = useState("Overview");

  const router = useRouter();
  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const ledgerState = useIdifState();
  const ledgerRecords = useLedgerStore((s) => s.records);

  const campaign = ledgerState.campaigns[0];
  const campaignRecord = ledgerRecords.find(
    (r) => r.type === "campaign" && r.to === campaign?.id,
  );
  const campaignDeadline =
    campaignRecord?.type === "campaign"
      ? (campaignRecord.payload as { deadline: string }).deadline
      : "2026-12-31T23:59:59.000Z";
  const campaignPledges = ledgerState.pledges.filter(
    (p) => p.to === campaign?.id,
  );
  const campaignMilestones = ledgerState.milestones.filter(
    (m) => m.to === campaign?.id,
  );
  const campaignUpdates = ledgerRecords.filter(
    (r) =>
      r.type === "campaign-update" &&
      (r.payload as { campaignId: string }).campaignId === campaign?.id &&
      r.status === "confirmed",
  );
  const now = useNow();
  const kycValid = ledgerState.kyc.some(
    (item) =>
      item.from === activeDid &&
      Date.parse(item.payload.expiresAt) > now,
  );

  const copy = async (value: string, label: string) => {
    await Clipboard.setStringAsync(value);
    toast.show(`${label} copied to clipboard`, "info");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title={campaign?.title ?? "Build the AquaLoop Prototype"}
          subtitle="Transparent milestone support anchored to project ledger."
        />

        {step === "campaign" ? (
          <>
            {/* Goal Card */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  color: colors.muted,
                }}
              >
                Campaign Goal
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  gap: 8,
                  marginTop: 6,
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 26,
                    color: colors.text,
                  }}
                >
                  {(campaign?.goal ?? 120000).toLocaleString()}{" "}
                  {campaign?.currency ?? "BIG"}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 14,
                    color: colors.muted,
                  }}
                >
                  ≈ ${(campaign?.valueUsd ?? 60000).toLocaleString()} USD
                </Text>
              </View>

              <View
                style={{
                  marginTop: 16,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <View>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: colors.muted,
                    }}
                  >
                    Confirmed Raised
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: colors.success,
                      marginTop: 2,
                    }}
                  >
                    {(campaign?.raised ?? 0).toLocaleString()}{" "}
                    {campaign?.currency ?? "BIG"}
                  </Text>
                </View>

                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: colors.muted,
                    }}
                  >
                    Pending Pledges
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: colors.primary,
                      marginTop: 2,
                    }}
                  >
                    {(campaign?.pending ?? 0).toLocaleString()}{" "}
                    {campaign?.currency ?? "BIG"}
                  </Text>
                </View>
              </View>

              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: colors.muted,
                  marginTop: 10,
                }}
              >
                Deadline · {new Date(campaignDeadline).toLocaleDateString()}
              </Text>
            </View>

            {/* Pill Navigation Tabs */}
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
              {["Overview", "Milestones", "Supporters", "Updates"].map((t) => (
                <Chip
                  key={t}
                  label={t}
                  selected={tab === t}
                  onPress={() => setTab(t)}
                />
              ))}
            </View>

            {tab === "Milestones" ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 16,
                  gap: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 16,
                    color: colors.text,
                  }}
                >
                  Project Milestones
                </Text>
                {campaignMilestones.map((milestone) => (
                  <View
                    key={milestone.txid}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 10,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <Text
                        style={{
                          fontFamily: "Inter_500Medium",
                          fontSize: 14,
                          color: colors.text,
                        }}
                      >
                        {milestone.payload.title}
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Inter_400Regular",
                          fontSize: 12,
                          color: colors.muted,
                          marginTop: 2,
                        }}
                      >
                        {milestone.payload.amount.toLocaleString()} BIG · Phase{" "}
                        {milestone.payload.index}
                      </Text>
                    </View>
                    <StatusBadge
                      status={
                        milestone.payload.status === "reached" ||
                        milestone.payload.status === "released"
                          ? "protected"
                          : "pending"
                      }
                      label={
                        milestone.payload.status[0].toUpperCase() +
                        milestone.payload.status.slice(1)
                      }
                    />
                  </View>
                ))}
              </View>
            ) : tab === "Supporters" ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 16,
                  gap: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 16,
                    color: colors.text,
                  }}
                >
                  Supporters
                </Text>
                {campaignPledges.length ? (
                  campaignPledges.map((pledge) => (
                    <View
                      key={pledge.txid}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            fontFamily: "Inter_500Medium",
                            fontSize: 14,
                            color: colors.text,
                          }}
                        >
                          {pledge.payload.anon
                            ? "Anonymous Supporter"
                            : pledge.from === seedDids.talia
                              ? "Talia Osei"
                              : pledge.from === seedDids.ben
                                ? "Ben Iro"
                                : pledge.from.slice(0, 18) + "…"}
                        </Text>
                        <Text
                          style={{
                            fontFamily: "Inter_400Regular",
                            fontSize: 12,
                            color: colors.muted,
                            marginTop: 2,
                          }}
                        >
                          {pledge.status === "confirmed" &&
                          pledge.payload.settlementVerified
                            ? "Verified settlement"
                            : "Pending settlement"}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 14,
                          color: colors.text,
                        }}
                      >
                        {pledge.payload.amount.toLocaleString()}{" "}
                        {pledge.payload.currency}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 14,
                      color: colors.muted,
                    }}
                  >
                    No pledges recorded yet.
                  </Text>
                )}
              </View>
            ) : tab === "Updates" ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 16,
                  gap: 12,
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 16,
                    color: colors.text,
                  }}
                >
                  Campaign Updates
                </Text>
                {campaignUpdates.length ? (
                  campaignUpdates.map((update) => (
                    <View
                      key={update.txid}
                      style={{
                        paddingVertical: 10,
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 14,
                          color: colors.text,
                        }}
                      >
                        {(update.payload as { title: string }).title}
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Inter_400Regular",
                          fontSize: 12,
                          color: colors.muted,
                          marginTop: 4,
                        }}
                      >
                        Anchored · {new Date(update.ts).toLocaleDateString()}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 14,
                      color: colors.muted,
                    }}
                  >
                    No published updates yet.
                  </Text>
                )}
              </View>
            ) : (
              <>
                {/* Campaign Model Selector */}
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 16,
                    color: colors.text,
                    marginBottom: 10,
                  }}
                >
                  Campaign Model
                </Text>
                <View style={{ gap: 8, marginBottom: 20 }}>
                  {[
                    "Free support",
                    "Reward",
                    "Public equity",
                    "Private equity",
                  ].map((item) => {
                    const locked =
                      (item === "Public equity" || item === "Private equity") &&
                      !kycValid;
                    const isSelected = model === item;
                    return (
                      <TouchableOpacity
                        key={item}
                        activeOpacity={0.7}
                        onPress={() => {
                          if (locked) {
                            toast.show(
                              "Identity verification required before selecting equity campaigns.",
                              "error",
                            );
                          } else {
                            setModel(item);
                          }
                        }}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: 14,
                          borderRadius: 12,
                          backgroundColor: isSelected
                            ? colors.surfaceVariant
                            : colors.surface,
                          borderWidth: 1,
                          borderColor: isSelected
                            ? colors.primary
                            : colors.border,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontFamily: "Inter_600SemiBold",
                              fontSize: 14,
                              color: isSelected ? colors.primary : colors.text,
                            }}
                          >
                            {item}
                          </Text>
                          {locked ? (
                            <Text
                              style={{
                                fontFamily: "Inter_400Regular",
                                fontSize: 12,
                                color: colors.muted,
                                marginTop: 2,
                              }}
                            >
                              Verification required
                            </Text>
                          ) : null}
                        </View>
                        {isSelected ? (
                          <Check size={18} color={colors.primary} />
                        ) : locked ? (
                          <LockKeyhole size={16} color={colors.muted} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Support Amount Card */}
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 16,
                    gap: 14,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 16,
                      color: colors.text,
                    }}
                  >
                    Pledge Support
                  </Text>

                  <View>
                    <Text
                      style={{
                        fontFamily: "Inter_500Medium",
                        fontSize: 13,
                        color: colors.muted,
                        marginBottom: 6,
                      }}
                    >
                      Amount (BIG)
                    </Text>
                    <TextInput
                      value={amount}
                      onChangeText={setAmount}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor={colors.muted}
                      style={{
                        height: 48,
                        borderRadius: 12,
                        backgroundColor: colors.background,
                        borderWidth: 1,
                        borderColor: colors.border,
                        paddingHorizontal: 14,
                        fontFamily: "Inter_500Medium",
                        fontSize: 16,
                        color: colors.text,
                      }}
                    />
                  </View>

                  {/* Preset Pills */}
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {["100", "500", "1000", "2500"].map((preset) => (
                      <TouchableOpacity
                        key={preset}
                        activeOpacity={0.7}
                        onPress={() => setAmount(preset)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 999,
                          backgroundColor:
                            amount === preset
                              ? colors.primary
                              : colors.surfaceVariant,
                          borderWidth: 1,
                          borderColor:
                            amount === preset ? colors.primary : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 12,
                            color:
                              amount === preset
                                ? colors.background
                                : colors.text,
                          }}
                        >
                          {preset} BIG
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Anonymous Switch */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 6,
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <Text
                        style={{
                          fontFamily: "Inter_500Medium",
                          fontSize: 14,
                          color: colors.text,
                        }}
                      >
                        Support anonymously
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Inter_400Regular",
                          fontSize: 12,
                          color: colors.muted,
                        }}
                      >
                        Hide identity from public ledger explorers
                      </Text>
                    </View>
                    <Switch
                      value={anonymous}
                      onValueChange={setAnonymous}
                      trackColor={{
                        false: colors.border,
                        true: colors.primary,
                      }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <Button
                    label="Continue to wallet transfer"
                    onPress={() => {
                      if (!amount.trim() || Number(amount) <= 0) {
                        toast.show(
                          "Please enter a valid pledge amount.",
                          "error",
                        );
                        return;
                      }
                      setStep("payment");
                    }}
                  />
                </View>
              </>
            )}
          </>
        ) : step === "payment" ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 16,
              gap: 16,
            }}
          >
            <View>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 18,
                  color: colors.text,
                }}
              >
                Transfer from Your Wallet
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                Copy the parameters below, then open your external wallet to
                complete the transfer.
              </Text>
            </View>

            {[
              ["Recipient DID", "did:idif:ada-okoye"],
              ["Pledge Amount", `${amount} BIG`],
              ["Memo / Reference", "AquaLoop campaign pledge"],
            ].map(([label, value]) => (
              <View key={label}>
                <Text
                  style={{
                    fontFamily: "Inter_500Medium",
                    fontSize: 12,
                    color: colors.muted,
                    marginBottom: 4,
                  }}
                >
                  {label}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => copy(value, label)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_500Medium",
                      fontSize: 14,
                      color: colors.text,
                      flex: 1,
                    }}
                  >
                    {value}
                  </Text>
                  <Copy size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ))}

            <Button
              label="Open wallet app"
              onPress={() => {
                void walletService
                  .openWallet({
                    address: "did:idif:ada-okoye",
                    token: "BIG",
                    amount: Number(amount),
                    memo: "AquaLoop campaign pledge",
                  })
                  .then((res) => {
                    if (res.opened) {
                      toast.show(
                        "Wallet opened. Complete transfer and choose 'I have paid'.",
                        "info",
                      );
                    } else {
                      setSimulatedWallet({
                        txRef: res.txRef,
                        payment: res.payment,
                      });
                    }
                  })
                  .catch((err) => {
                    toast.show(
                      err instanceof Error
                        ? err.message
                        : "Failed to open wallet",
                      "error",
                    );
                  });
              }}
            />

            {simulatedWallet ? (
              <View
                style={{
                  backgroundColor: colors.surfaceVariant,
                  borderRadius: 12,
                  padding: 14,
                  gap: 8,
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 14,
                    color: colors.primary,
                  }}
                >
                  Simulated Wallet Confirmation
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  Ref: {simulatedWallet.txRef}
                </Text>
                <Button
                  label="Confirm simulated payment"
                  size="sm"
                  onPress={() => {
                    setReference(simulatedWallet.txRef);
                    setSimulatedWallet(null);
                    setStep("reference");
                  }}
                />
              </View>
            ) : null}

            <Button
              label="I have paid"
              variant="secondary"
              onPress={() => setStep("reference")}
            />
            <Button
              label="Back to campaign"
              variant="ghost"
              onPress={() => setStep("campaign")}
            />
          </View>
        ) : step === "reference" ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 16,
              gap: 16,
            }}
          >
            <View>
              <Text
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 18,
                  color: colors.text,
                }}
              >
                Confirm Transfer Reference
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                Enter the transaction reference from your wallet receipt to
                verify on ledger.
              </Text>
            </View>

            <TextInput
              value={reference}
              onChangeText={setReference}
              placeholder="e.g. 0x8f... or tx-uuid"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />

            <Button
              label="Submit verification request"
              onPress={() => {
                void (async () => {
                  if (!reference.trim()) {
                    toast.show("Please enter transaction reference.", "error");
                    return;
                  }
                  if (walletLocked) {
                    router.push("/wallet-locked?returnTo=campaign" as never);
                    return;
                  }
                  try {
                    const settlement = await settlementService.verify({
                      txRef: reference.trim(),
                      toAddress: "did:idif:ada-okoye",
                      token: "BIG",
                      amount: Number(amount),
                      memo: "AquaLoop campaign pledge",
                    });

                    setVerificationMessage(
                      settlement.settled
                        ? "Transfer verified. Pledge will be confirmed by ledger."
                        : "Pledge pending settlement verification.",
                    );

                    await chainService.anchor(
                      "pledge",
                      {
                        campaignId: "campaign-aqualoop",
                        amount: Number(amount),
                        currency: "BIG",
                        txRef: reference.trim(),
                        anon: anonymous,
                        settlementVerified: settlement.settled,
                      },
                      { from: activeDid, to: "campaign-aqualoop" },
                    );

                    toast.show("Pledge recorded successfully", "success");
                    setStep("result");
                  } catch (err) {
                    toast.show(
                      err instanceof Error
                        ? err.message
                        : "Failed to record pledge",
                      "error",
                    );
                  }
                })();
              }}
            />

            <Button
              label="Back"
              variant="ghost"
              onPress={() => setStep("payment")}
            />
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 20,
              alignItems: "center",
              gap: 12,
            }}
          >
            <ShieldCheck size={36} color={colors.primary} />
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 18,
                color: colors.text,
                textAlign: "center",
              }}
            >
              {verificationMessage.startsWith("Transfer verified")
                ? "Transfer Verified & Anchored"
                : "Pledge Verification Pending"}
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
                textAlign: "center",
                lineHeight: 18,
              }}
            >
              Reference submitted: {reference}. Value transfers are anchored
              directly between wallets with zero IDIF intermediary holding.
            </Text>
            <Button
              label="Return to campaign overview"
              onPress={() => {
                setStep("campaign");
                setTab("Overview");
              }}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Worklog Screen                                 */
/* -------------------------------------------------------------------------- */
export function WorklogScreen() {
  const [description, setDescription] = useState(
    "Desiccant wheel CAD model v2",
  );
  const [hours, setHours] = useState("6.5");
  const [projectId, setProjectId] = useState("");
  const [payoutAmount, setPayoutAmount] = useState("390");
  const [txRef, setTxRef] = useState("");
  const [verification, setVerification] = useState<
    "Not checked" | "Verified" | "Not found"
  >("Not checked");
  const [busy, setBusy] = useState(false);

  const router = useRouter();
  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const ledgerState = useIdifState();
  const worklogs = ledgerState.worklogs.filter(
    (entry) => entry.from === activeDid,
  );
  const projects = ledgerState.projects.filter(
    (project) =>
      project.ownerDid === activeDid ||
      ledgerState.members.some(
        (member) => member.groupId === project.groupId && member.did === activeDid,
      ),
  );
  const selectedProject =
    projects.find((project) => project.id === projectId) ?? projects[0];

  async function submitWorklog() {
    if (!description.trim() || Number(hours) <= 0) {
      toast.show("Please enter a description and positive hours.", "error");
      return;
    }
    if (!selectedProject) {
      toast.show("Create or join a project before logging work.", "error");
      return;
    }
    if (walletLocked) {
      router.push("/wallet-locked?returnTo=worklog" as never);
      return;
    }
    setBusy(true);
    try {
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .slice(0, 10);
      await chainService.anchor(
        "worklog",
        {
          projectId: selectedProject.groupId || selectedProject.id,
          hours: Number(hours),
          desc: description.trim(),
          periodStart,
          periodEnd: now.toISOString().slice(0, 10),
          status: "submitted",
          memberDid: activeDid,
        },
        { from: activeDid, to: selectedProject.groupId || selectedProject.id },
      );
      toast.show("Worklog appended to ledger.", "success");
      setDescription("");
      setHours("");
    } catch (error) {
      toast.show(
        error instanceof Error ? error.message : "Failed to record worklog",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyPayout() {
    if (!txRef.trim()) {
      toast.show("Please enter transaction reference to verify.", "error");
      return;
    }
    if (!selectedProject) {
      toast.show("Select a project before verifying a payout.", "error");
      return;
    }
    const amount = Number(payoutAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.show("Enter a positive payout amount.", "error");
      return;
    }
    try {
      const result = await settlementService.verify({
        txRef: txRef.trim(),
        toAddress: activeDid,
        token: "BIG",
        amount,
        memo: `${selectedProject.title} worklog payout`,
      });
      const status = result.settled ? "Verified" : "Not found";
      setVerification(status);
      toast.show(
        result.settled
          ? "Payout settlement verified on chain."
          : "Transaction reference not found yet.",
        result.settled ? "success" : "error",
      );
    } catch {
      setVerification("Not found");
      toast.show("Unable to verify payout reference.", "error");
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Worklog & Payouts"
          subtitle="Cryptographically record work and verify wallet-to-wallet transfers."
        />

        {/* Log contribution card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 14,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          >
            Log New Contribution
          </Text>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              Project
            </Text>
            {projects.length ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {projects.map((project) => {
                  const active = selectedProject?.id === project.id;
                  return (
                    <Pressable
                      key={project.id}
                      testID={`worklog-project-${project.id}`}
                      onPress={() => setProjectId(project.id)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 999,
                        borderWidth: 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? `${colors.primary}22` : colors.background,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 12,
                          color: active ? colors.primary : colors.muted,
                        }}
                      >
                        {project.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.muted,
                }}
              >
                No projects yet. Create or join a project to log work.
              </Text>
            )}
          </View>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              Description of Work
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What task or component did you complete?"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={3}
              style={{
                minHeight: 80,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                color: colors.text,
                textAlignVertical: "top",
              }}
            />
          </View>

          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              Hours Worked
            </Text>
            <TextInput
              value={hours}
              onChangeText={setHours}
              keyboardType="decimal-pad"
              placeholder="e.g. 4.5"
              placeholderTextColor={colors.muted}
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />
          </View>

          <Button
            label={busy ? "Submitting to ledger…" : "Sign & Submit Worklog"}
            disabled={busy}
            onPress={() => {
              void submitWorklog();
            }}
          />
        </View>

        {/* Ledger worklogs history */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          >
            Recent Worklogs
          </Text>
          {worklogs.length ? (
            worklogs.map((entry) => (
              <View
                key={entry.txid}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 4,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: colors.text,
                      flex: 1,
                    }}
                  >
                    {entry.payload.desc}
                  </Text>
                  <StatusBadge
                    status={
                      entry.payload.status === "settled"
                        ? "protected"
                        : "pending"
                    }
                    label={`${entry.payload.hours}h · ${entry.payload.status}`}
                  />
                </View>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 11,
                    color: colors.muted,
                  }}
                >
                  Tx: {entry.txid.slice(0, 14)}…{entry.txid.slice(-6)}
                </Text>
              </View>
            ))
          ) : (
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
              }}
            >
              No worklogs recorded for active identity.
            </Text>
          )}
        </View>

        {/* Payout verification card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 14,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          >
            Verify Payout Receipt
          </Text>
          <TextInput
            value={txRef}
            onChangeText={setTxRef}
            placeholder="Enter payment reference (txRef)"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 14,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              Payout Amount (BIG)
            </Text>
            <TextInput
              value={payoutAmount}
              onChangeText={setPayoutAmount}
              keyboardType="decimal-pad"
              placeholder="390"
              placeholderTextColor={colors.muted}
              testID="payout-amount-input"
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />
          </View>
          <Button
            label="Verify on chain"
            variant="secondary"
            onPress={() => {
              void verifyPayout();
            }}
          />

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
              }}
            >
              Settlement Status
            </Text>
            <StatusBadge
              status={verification === "Verified" ? "protected" : "pending"}
              label={verification}
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Search Screen                                 */
/* -------------------------------------------------------------------------- */
export function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [campaignText, setCampaignText] = useState("");
  const toast = useToast();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Global Search"
          subtitle="Discover verified ideas, projects, collaborators, and campaigns."
        />

        {/* Search input bar */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 14,
            height: 48,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 20,
          }}
        >
          <Search size={18} color={colors.muted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search projects, DIDs, patents, or tags"
            placeholderTextColor={colors.muted}
            style={{
              flex: 1,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
        </View>

        {/* Campaign Drafter Assistant */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          >
            Draft Campaign With Assistant
          </Text>
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              color: colors.muted,
              lineHeight: 18,
            }}
          >
            Describe your idea or initiative. A draft will open for your private
            review; nothing is committed to the ledger without your explicit
            signature.
          </Text>

          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="e.g. Decentralized solar microgrid prototype for community water desalinization in West Africa..."
            placeholderTextColor={colors.muted}
            multiline
            numberOfLines={4}
            style={{
              minHeight: 90,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 12,
              fontFamily: "Inter_400Regular",
              fontSize: 14,
              color: colors.text,
              textAlignVertical: "top",
            }}
          />

          <Button
            label="Generate structured draft"
            onPress={() => {
              if (!draft.trim()) {
                toast.show(
                  "Please enter a short description to draft from.",
                  "error",
                );
                return;
              }
              setCampaignText(
                `Campaign Proposal\n\n${draft.trim()}\n\nMilestones & Deliverables:\n• Phase 1: Cryptographic architecture & open peer review\n• Phase 2: Hardware prototyping & zero-knowledge telemetry\n\nAll funding pledges will settle wallet-to-wallet with public milestone governance.`,
              );
              setApprovalOpen(true);
            }}
          />
        </View>

        {approvalOpen ? (
          <View
            style={{
              backgroundColor: colors.surfaceVariant,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.primary,
              padding: 16,
              gap: 12,
              marginTop: 16,
            }}
          >
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 16,
                color: colors.primary,
              }}
            >
              Review Generated Draft
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.text,
                lineHeight: 20,
              }}
            >
              {campaignText}
            </Text>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
              <View style={{ flex: 1 }}>
                <Button
                  label="Approve draft"
                  onPress={() => {
                    setApprovalOpen(false);
                    toast.show("Draft approved for your workspace.", "success");
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Keep editing"
                  variant="secondary"
                  onPress={() => setApprovalOpen(false)}
                />
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Invite Screen                                */
/* -------------------------------------------------------------------------- */
export function InviteScreen() {
  const [idType, setIdType] = useState<"username" | "email">("username");
  const [identifier, setIdentifier] = useState("");
  const [selectedRole, setSelectedRole] = useState<TeamRole>("Contributor");
  const [taskDesc, setTaskDesc] = useState("");
  const [busy, setBusy] = useState(false);

  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);

  const handleSendInvite = async () => {
    if (!identifier.trim()) {
      toast.show("Please enter a collaborator identifier or email.", "error");
      return;
    }
    if (idType === "email" && !identifier.includes("@")) {
      toast.show("Please enter a valid email address.", "error");
      return;
    }
    setBusy(true);
    try {
      await chainService.anchor(
        "group-invite",
        {
          groupId:
            "0000000000000000000000000000000000000000000000000000000000000001",
          inviteeDid: identifier.startsWith("did:")
            ? identifier
            : idType === "email"
              ? `did:idif:${identifier.replace(/[@.]/g, "-")}`
              : `did:idif:${identifier.replace("@", "")}`,
          role: selectedRole,
          status: "pending",
          taskDescription: taskDesc.trim(),
        },
        { from: activeDid, to: "group-aqualoop" },
      );
      toast.show("Invitation anchored to project ledger.", "success");
      setIdentifier("");
      setTaskDesc("");
    } catch (e) {
      toast.show(
        e instanceof Error ? e.message : "Failed to anchor invitation",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const copyInviteLink = async () => {
    const link = `https://idif.network/invite/group-aqualoop?ref=${activeDid}`;
    await Clipboard.setStringAsync(link);
    toast.show("Invite link copied to clipboard.", "info");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Invite Collaborator"
          subtitle="Add trusted researchers, engineers, or reviewers to your encrypted workspace."
        />

        {/* Quick invite link card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            marginBottom: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 14,
                color: colors.text,
              }}
            >
              Share Project Invite Link
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                color: colors.muted,
                marginTop: 2,
              }}
            >
              Allow verified peers to request access
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={copyInviteLink}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: colors.surfaceVariant,
              borderWidth: 1,
              borderColor: colors.border,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Copy size={14} color={colors.primary} />
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 13,
                color: colors.primary,
              }}
            >
              Copy Link
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form card */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 16,
          }}
        >
          {/* Identity Type Switcher */}
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 8,
              }}
            >
              Identification Method
            </Text>
            <View
              style={{
                flexDirection: "row",
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 3,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIdType("username")}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor:
                    idType === "username" ? colors.primary : "transparent",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 13,
                    color:
                      idType === "username"
                        ? colors.background
                        : colors.muted,
                  }}
                >
                  Username / DID
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIdType("email")}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor:
                    idType === "email" ? colors.primary : "transparent",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 13,
                    color:
                      idType === "email" ? colors.background : colors.muted,
                  }}
                >
                  Email Address
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Identifier Input */}
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              {idType === "email"
                ? "Collaborator Email"
                : "Username or DID"}
            </Text>
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              placeholder={
                idType === "email"
                  ? "e.g. researcher@institution.edu"
                  : "e.g. did:idif:... or @username"
              }
              placeholderTextColor={colors.muted}
              keyboardType={idType === "email" ? "email-address" : "default"}
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                height: 48,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 14,
                fontFamily: "Inter_500Medium",
                fontSize: 15,
                color: colors.text,
              }}
            />
          </View>

          {/* Role Selection */}
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 8,
              }}
            >
              Assigned Project Role
            </Text>
            <View style={{ gap: 8 }}>
              {(["Maintainer", "Contributor", "Viewer"] as TeamRole[]).map(
                (role) => {
                  const selected = selectedRole === role;
                  return (
                    <TouchableOpacity
                      key={role}
                      activeOpacity={0.7}
                      onPress={() => setSelectedRole(role)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: 12,
                        borderRadius: 12,
                        backgroundColor: selected
                          ? colors.surfaceVariant
                          : colors.background,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                      }}
                    >
                      <View>
                        <Text
                          style={{
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 14,
                            color: selected ? colors.primary : colors.text,
                          }}
                        >
                          {role}
                        </Text>
                        <Text
                          style={{
                            fontFamily: "Inter_400Regular",
                            fontSize: 12,
                            color: colors.muted,
                            marginTop: 2,
                          }}
                        >
                          {role === "Maintainer"
                            ? "Can merge commits, invite peers, and sign records"
                            : role === "Contributor"
                              ? "Can push files and submit verified work items"
                              : "Read-only access to files and discussions"}
                        </Text>
                      </View>
                      {selected ? (
                        <Check size={18} color={colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                },
              )}
            </View>
          </View>

          {/* Optional Task Note */}
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 13,
                color: colors.muted,
                marginBottom: 6,
              }}
            >
              Invitation Note / Objective (Optional)
            </Text>
            <TextInput
              value={taskDesc}
              onChangeText={setTaskDesc}
              placeholder="e.g. Lead cryptography audit for zero-knowledge airgap module"
              placeholderTextColor={colors.muted}
              multiline
              numberOfLines={2}
              style={{
                minHeight: 64,
                borderRadius: 12,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                color: colors.text,
                textAlignVertical: "top",
              }}
            />
          </View>

          <Button
            label={
              busy ? "Anchoring invitation…" : "Send Cryptographic Invitation"
            }
            disabled={busy}
            onPress={() => {
              void handleSendInvite();
            }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                                People Screen                               */
/* -------------------------------------------------------------------------- */
export function PeopleScreen() {
  const [filter, setFilter] = useState("");
  const router = useRouter();

  const people = PERSON_DIRECTORY.map((person) => ({
    name: person.name,
    role: person.role,
    did: person.did,
    specialty: person.skills.join(", "),
    verified: true,
  }));

  const filtered = people.filter(
    (p) =>
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      p.specialty.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Peer Directory"
          subtitle="Discover verified collaborators with signed cryptographic credentials."
        />

        {isBackendLive ? (
          <Text
            style={{
              marginBottom: 12,
              fontFamily: "Inter_400Regular",
              fontSize: 11,
              lineHeight: 16,
              color: colors.muted,
            }}
          >
            This directory lists seed profiles. Open a profile posted in the
            feed, or search, to reach a live did:key account.
          </Text>
        ) : null}

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingHorizontal: 14,
            height: 48,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 16,
          }}
        >
          <Search size={18} color={colors.muted} />
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Search by name, role or specialty"
            placeholderTextColor={colors.muted}
            style={{
              flex: 1,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
        </View>

        <View style={{ gap: 10 }}>
          {filtered.map((person) => (
            <View
              key={person.did}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                      color: colors.text,
                    }}
                  >
                    {person.name}
                  </Text>
                  <StatusBadge status="protected" label="Verified" />
                </View>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                    color: colors.primary,
                    marginTop: 2,
                  }}
                >
                  {person.role} · {person.specialty}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 11,
                    color: colors.muted,
                    marginTop: 4,
                  }}
                >
                  {person.did}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  router.push(`/people/${encodeURIComponent(person.did)}` as never);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceVariant,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 12,
                    color: colors.primary,
                  }}
                >
                  View profile
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Projects Screen                              */
/* -------------------------------------------------------------------------- */
export function ProjectsScreen() {
  const router = useRouter();

  const projects = [
    {
      id: "project-aqualoop",
      title: "AquaLoop Closed-Loop Desalination",
      category: "CleanTech",
      stage: "Active Phase 4",
      collaborators: 8,
    },
    {
      id: "project-open-atlas",
      title: "Open Atlas Sovereign Mesh Node",
      category: "Decentralized Systems",
      stage: "Open Enclave",
      collaborators: 14,
    },
    {
      id: "project-seed-library",
      title: "Seed Library Heirloom Provenance",
      category: "Open Science",
      stage: "Pledge Stage",
      collaborators: 6,
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Open Projects"
          subtitle="Discover protected collaborative workspaces seeking contributors."
        />

        <View style={{ gap: 12 }}>
          {projects.map((proj) => (
            <TouchableOpacity
              key={proj.id}
              activeOpacity={0.7}
              onPress={() => {
                router.push(`/(tabs)/projects/${proj.id}` as never);
              }}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 15,
                      color: colors.text,
                    }}
                  >
                    {proj.title}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 13,
                      color: colors.muted,
                      marginTop: 4,
                    }}
                  >
                    {proj.category} · {proj.collaborators} contributors
                  </Text>
                </View>
                <StatusBadge status="protected" label={proj.stage} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Tasks Screen                                */
/* -------------------------------------------------------------------------- */
export function TasksScreen() {
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();
  const [board, setBoard] = useState<BoardTask[]>([]);
  const [title, setTitle] = useState("");
  const [spec, setSpec] = useState("");
  const [busy, setBusy] = useState(false);

  const refreshBoard = async () => {
    if (!isBackendLive) return;
    setBoard(await taskService.list(activeDid));
  };

  useEffect(() => {
    if (!isBackendLive) return;
    let cancelled = false;
    taskService
      .list(activeDid)
      .then((rows) => {
        if (!cancelled) setBoard(rows);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeDid]);

  const rows = isBackendLive
    ? board.map((task) => ({
        id: task.id,
        title: task.title,
        detail:
          task.spec?.trim() ||
          taskService.projectIdOf(task) ||
          "dai board task",
        status:
          task.status === "done"
            ? ("protected" as const)
            : ("pending" as const),
        label: String(task.status),
        done: task.status === "done",
      }))
    : state.tasks.map((record) => {
        const payload = record.payload;
        return {
          id: payload.taskId,
          title: payload.title,
          detail: payload.description || payload.projectId || "Task",
          status:
            payload.status === "done"
              ? ("protected" as const)
              : ("pending" as const),
          label: String(payload.status),
          done: payload.status === "done",
        };
      });

  async function createTask() {
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const project = state.projects.find(
        (entry) => entry.ownerDid === activeDid,
      );
      await taskService.create({
        title,
        spec,
        projectId: project?.id,
      });
      setTitle("");
      setSpec("");
      await refreshBoard();
      toast.show("Task anchored to the ledger.", "success");
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === "WALLET_LOCKED"
          ? "Unlock your wallet to create a task."
          : "Could not create the task.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function markDone(taskId: string) {
    try {
      await taskService.setStatus(taskId, "done");
      await refreshBoard();
      toast.show("Task marked done.", "success");
    } catch (error) {
      toast.show(
        error instanceof Error && error.message === "WALLET_LOCKED"
          ? "Unlock your wallet to update the task."
          : "Could not update the task.",
        "error",
      );
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Verifiable Tasks"
          subtitle="dai board tasks anchored as signed social.dai-task records."
        />

        <View
          style={{
            marginTop: 8,
            marginBottom: 14,
            padding: 14,
            borderRadius: 14,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            gap: 8,
          }}
        >
          <Text
            style={{
              fontFamily: "Inter_600SemiBold",
              fontSize: 13,
              color: colors.text,
            }}
          >
            New task
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Task title"
            placeholderTextColor={colors.muted}
            testID="task-title-input"
            style={{
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 12,
              paddingVertical: 9,
              color: colors.text,
              fontFamily: "Inter_400Regular",
              fontSize: 14,
            }}
          />
          <TextInput
            value={spec}
            onChangeText={setSpec}
            placeholder="Specification / acceptance criteria"
            placeholderTextColor={colors.muted}
            multiline
            testID="task-spec-input"
            style={{
              minHeight: 64,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 12,
              paddingVertical: 9,
              color: colors.text,
              fontFamily: "Inter_400Regular",
              fontSize: 13,
            }}
          />
          <TouchableOpacity
            onPress={() => void createTask()}
            disabled={busy || !title.trim()}
            testID="task-create-btn"
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor:
                title.trim() && !busy ? colors.primary : colors.surfaceVariant,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 12,
                color: colors.background,
              }}
            >
              {busy ? "Anchoring…" : "Anchor task"}
            </Text>
          </TouchableOpacity>
        </View>

        {rows.length === 0 ? (
          <View
            style={{
              padding: 18,
              borderRadius: 14,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 14,
                color: colors.text,
              }}
            >
              No tasks anchored yet
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontFamily: "Inter_400Regular",
                fontSize: 12,
                lineHeight: 18,
                color: colors.muted,
              }}
            >
              Create the first task above; it is signed by your wallet key.
            </Text>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          {rows.map((task) => (
            <View
              key={task.id}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: colors.text,
                  }}
                >
                  {task.title}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 4,
                  }}
                  numberOfLines={2}
                >
                  {task.detail}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <StatusBadge status={task.status} label={task.label} />
                {!task.done ? (
                  <TouchableOpacity
                    onPress={() => void markDone(task.id)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 10,
                        color: colors.primary,
                      }}
                    >
                      Mark done
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Messages Screen                              */
/* -------------------------------------------------------------------------- */
export function MessagesScreen() {
  const threads = [
    {
      id: "thread-1",
      sender: "Elena Vance",
      role: "Lead Cryptographer",
      snippet:
        "Updated gate parameters in section 3. Verified against overflow.",
      time: "25m ago",
    },
    {
      id: "thread-2",
      sender: "Marcus Thorne",
      role: "Systems Engineer",
      snippet: "Sub-second peer handoff latency verified on testnet mesh.",
      time: "2h ago",
    },
    {
      id: "thread-3",
      sender: "Talia Osei",
      role: "Legal Counsel",
      snippet:
        "Notarized filing draft ready for zero-knowledge hash anchoring.",
      time: "Yesterday",
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Encrypted Messages"
          subtitle="Peer-to-peer verified communication with signed cryptographic history."
        />

        <View style={{ gap: 10 }}>
          {threads.map((thread) => (
            <View
              key={thread.id}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: colors.text,
                  }}
                >
                  {thread.sender}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  {thread.time}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: colors.primary,
                  marginTop: 2,
                }}
              >
                {thread.role}
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.onSurfaceVariant,
                  marginTop: 6,
                }}
              >
                {thread.snippet}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Notifications Screen                            */
/* -------------------------------------------------------------------------- */
export function NotificationsScreen() {
  const notifications = [
    {
      id: "notif-1",
      title: "Pledge Settlement Confirmed",
      detail: "Ada Okoye verified your 500 BIG pledge for AquaLoop prototype.",
      time: "10m ago",
      status: "protected" as const,
      label: "Confirmed",
    },
    {
      id: "notif-2",
      title: "New Collaborator Anchored",
      detail: "Elena Vance joined AquaLoop cryptographic workspace.",
      time: "1h ago",
      status: "published" as const,
      label: "Anchored",
    },
    {
      id: "notif-3",
      title: "Worklog Milestone Settled",
      detail: "6.5 hours logged for CAD v2 released from escrow.",
      time: "3h ago",
      status: "protected" as const,
      label: "Settled",
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Notifications"
          subtitle="Cryptographic events, milestone settlements, and ledger notifications."
        />

        <View style={{ gap: 10 }}>
          {notifications.map((item) => (
            <View
              key={item.id}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: colors.text,
                    flex: 1,
                  }}
                >
                  {item.title}
                </Text>
                <StatusBadge status={item.status} label={item.label} />
              </View>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  color: colors.onSurfaceVariant,
                  marginTop: 6,
                }}
              >
                {item.detail}
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 11,
                  color: colors.muted,
                  marginTop: 6,
                }}
              >
                {item.time}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Verification Screen                             */
/* -------------------------------------------------------------------------- */
export function VerificationScreen() {
  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Identity Verification"
          subtitle="Cryptographic zero-knowledge proofs and KYC credentials."
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 14,
            marginBottom: 16,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View>
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 15,
                  color: colors.text,
                }}
              >
                Level 2 Sovereign Verification
              </Text>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: colors.muted,
                  marginTop: 2,
                }}
              >
                Expires in 340 days
              </Text>
            </View>
            <StatusBadge status="protected" label="Active & Valid" />
          </View>

          <View
            style={{
              padding: 12,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 11,
                color: colors.muted,
              }}
            >
              Verified Sovereign DID
            </Text>
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 13,
                color: colors.text,
                marginTop: 2,
              }}
            >
              {activeDid}
            </Text>
          </View>

          <Button
            label="Re-verify credentials"
            variant="secondary"
            onPress={() => {
              toast.show(
                "Verification proofs refreshed with local enclave.",
                "success",
              );
            }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Application Screen                              */
/* -------------------------------------------------------------------------- */
export function ApplicationScreen() {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Application Status"
          subtitle="Review your protected workspace and accelerator submission states."
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text
              style={{
                fontFamily: "Inter_600SemiBold",
                fontSize: 15,
                color: colors.text,
              }}
            >
              AquaLoop Phase 4 Accelerator
            </Text>
            <StatusBadge status="protected" label="Approved" />
          </View>
          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 13,
              color: colors.onSurfaceVariant,
              lineHeight: 18,
            }}
          >
            Application reviewed and cryptographic enclave access granted. All
            milestones are governed by multi-signature smart escrow.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Settings Screen                                */
/* -------------------------------------------------------------------------- */
export function SettingsScreen() {
  const router = useRouter();
  const toast = useToast();
  const lockWallet = useAuthStore((s) => s.lockWallet);

  const sections = [
    {
      title: "Plans & Billing",
      subtitle: "Manage your tier and workspace licenses",
      action: () => router.push("/ui-kit" as never),
    },
    {
      title: "Identity Verification",
      subtitle: "Zero-knowledge KYC status and sovereign credentials",
      action: () =>
        toast.show("Identity credentials active and protected.", "info"),
    },
    {
      title: "Privacy & Enclave Security",
      subtitle: "Airgap enclave controls and encryption keys",
      action: () => toast.show("Enclave integrity sealed.", "info"),
    },
    {
      title: "Lock Sovereign Wallet",
      subtitle: "Require PIN or biometric verification for signing",
      action: () => {
        lockWallet();
        toast.show("Wallet locked securely.", "info");
      },
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Settings"
          subtitle="Identity, encryption keys, and account security controls."
        />

        <View style={{ gap: 10 }}>
          {sections.map((item) => (
            <TouchableOpacity
              key={item.title}
              activeOpacity={0.7}
              onPress={item.action}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                    color: colors.text,
                  }}
                >
                  {item.title}
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 13,
                    color: colors.muted,
                    marginTop: 2,
                  }}
                >
                  {item.subtitle}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Main DesignScreen Router                        */
/* -------------------------------------------------------------------------- */
export function DesignScreen({ kind }: { kind: ScreenKind }) {
  if (kind === "campaign") return <CampaignScreen />;
  if (kind === "worklog") return <WorklogScreen />;
  if (kind === "search") return <SearchScreen />;
  if (kind === "investments") return <FundsReceivedScreen />;
  if (kind === "billing") return <PlanScreenBlock />;
  if (kind === "invite") return <InviteScreen />;
  if (kind === "people") return <PeopleScreen />;
  if (kind === "projects") return <ProjectsScreen />;
  if (kind === "tasks") return <TasksScreen />;
  if (kind === "messages") return <MessagesScreen />;
  if (kind === "notifications") return <NotificationsScreen />;
  if (kind === "verification") return <VerificationScreen />;
  if (kind === "application") return <ApplicationScreen />;
  if (kind === "settings") return <SettingsScreen />;

  return <ProjectsScreen />;
}

/* -------------------------------------------------------------------------- */
/*                               ProtectionCard                               */
/* -------------------------------------------------------------------------- */
export function ProtectionCard() {
  const [contact, setContact] = useState("");
  const [expanded, setExpanded] = useState(false);
  const toast = useToast();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        gap: 12,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setExpanded(!expanded)}
      >
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
            color: colors.text,
          }}
        >
          Request Legal Filing via Certified Partner (Optional)
        </Text>
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 13,
            color: colors.muted,
            marginTop: 4,
            lineHeight: 18,
          }}
        >
          Prepare provisional patent, trademark, copyright, trade secret or
          industrial design filing with accredited counsel.
        </Text>
      </TouchableOpacity>

      {expanded ? (
        <View style={{ gap: 10, marginTop: 4 }}>
          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder="Email address for legal correspondence"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              height: 48,
              borderRadius: 12,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 14,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
              color: colors.text,
            }}
          />
          <Button
            label="Submit interest form"
            variant="secondary"
            onPress={() => {
              if (!contact.trim() || !contact.includes("@")) {
                toast.show("Please enter a valid email address.", "error");
                return;
              }
              toast.show(
                "Interest form submitted. Certified legal partner will contact you.",
                "success",
              );
              setContact("");
              setExpanded(false);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                           WalletPaymentScreen                              */
/* -------------------------------------------------------------------------- */
export function WalletPaymentScreen() {
  const toast = useToast();

  const copy = async (value: string, label: string) => {
    await Clipboard.setStringAsync(value);
    toast.show(`${label} copied to clipboard.`, "info");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Direct Wallet Payment"
          subtitle="Copy the transaction details, then open your wallet app to transfer."
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 16,
          }}
        >
          {[
            ["Destination Address", "big1q7...8k2m"],
            ["Pledge Amount", "500 BIG"],
            ["Transfer Memo", "Open Atlas pledge"],
          ].map(([label, value]) => (
            <View key={label}>
              <Text
                style={{
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                  color: colors.muted,
                  marginBottom: 4,
                }}
              >
                {label}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => copy(value, label)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_500Medium",
                    fontSize: 14,
                    color: colors.text,
                    flex: 1,
                  }}
                >
                  {value}
                </Text>
                <Copy size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ))}

          <Button
            label="Open connected wallet"
            onPress={() => {
              toast.show(
                "Please connect a supported wallet to complete the transfer.",
                "info",
              );
            }}
          />

          <Text
            style={{
              fontFamily: "Inter_400Regular",
              fontSize: 12,
              color: colors.muted,
              textAlign: "center",
            }}
          >
            Pledge remains pending until cryptographic settlement is verified on
            chain.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                           FundsReceivedScreen                              */
/* -------------------------------------------------------------------------- */
export function FundsReceivedScreen() {
  const ledgerState = useIdifState();
  const pledges = ledgerState.pledges.filter(
    (p) => p.status === "confirmed" && p.payload.settlementVerified,
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Funds Received"
          subtitle="Settlements transfer directly to the creator wallet with verifiable proof."
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
          }}
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: colors.text,
            }}
          >
            Confirmed Pledges
          </Text>

          {pledges.length ? (
            pledges.map((pledge) => (
              <View
                key={pledge.txid}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 14,
                      color: colors.text,
                    }}
                  >
                    {pledge.payload.anon
                      ? "Anonymous Supporter"
                      : pledge.from === seedDids.talia
                        ? "Talia Osei"
                        : pledge.from === seedDids.ben
                          ? "Ben Iro"
                          : `${pledge.from.slice(0, 14)}…`}
                  </Text>
                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 12,
                      color: colors.muted,
                      marginTop: 2,
                    }}
                  >
                    Confirmed · {pledge.txid.slice(0, 10)}…
                    {pledge.txid.slice(-6)}
                  </Text>
                </View>

                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 15,
                    color: colors.success,
                  }}
                >
                  {pledge.payload.amount.toLocaleString()}{" "}
                  {pledge.payload.currency}
                </Text>
              </View>
            ))
          ) : (
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                color: colors.muted,
              }}
            >
              No confirmed pledges yet.
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            WalletLockedScreen                              */
/* -------------------------------------------------------------------------- */
export function WalletLockedScreen() {
  const toast = useToast();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingHorizontal: 16,
        paddingTop: 48,
        justifyContent: "center",
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 24,
          alignItems: "center",
          gap: 14,
        }}
      >
        <LockKeyhole size={36} color={colors.primary} />
        <Text
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 22,
            color: colors.text,
          }}
        >
          Sovereign Wallet Locked
        </Text>
        <Text
          style={{
            fontFamily: "Inter_400Regular",
            fontSize: 14,
            color: colors.muted,
            textAlign: "center",
            lineHeight: 20,
          }}
        >
          Unlock your wallet key with your device credential before signing
          cryptographic ledger records.
        </Text>

        <View style={{ width: "100%", gap: 10, marginTop: 8 }}>
          <Button
            label="Unlock with device"
            onPress={() => {
              toast.show("Biometric authentication verified.", "success");
            }}
          />
          <Button
            label="Use Security PIN"
            variant="secondary"
            onPress={() => {
              toast.show("PIN authentication verified.", "success");
            }}
          />
        </View>
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                         CertificateDetailsScreen                           */
/* -------------------------------------------------------------------------- */
type DetailRow = { label: string; value: string; copy?: string };

function shortHash(value: string, head = 10, tail = 8) {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function CertificateDetailsScreen({
  ipId: requestedIpId,
  txid: requestedTxid,
}: { ipId?: string; txid?: string } = {}) {
  const router = useRouter();
  const toast = useToast();
  const records = useLedgerStore((s) => s.records);
  // Prefer the exact anchor the caller came from. Falling back to "latest"
  // keeps the guide's unparameterised link working, but publish success always
  // passes the ipId/txid it just created.
  const registrations = records.filter((item) => item.type === "ip-register");
  const byTxid = requestedTxid
    ? registrations.find((item) => item.txid === requestedTxid) ?? null
    : null;
  const byIpId = requestedIpId
    ? [...registrations]
        .filter(
          (item) => (item.payload as { ipId?: string }).ipId === requestedIpId,
        )
        .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))[0] ?? null
    : null;
  const record =
    byTxid ??
    byIpId ??
    (requestedTxid || requestedIpId
      ? null
      : [...registrations].sort(
          (a, b) => Date.parse(b.ts) - Date.parse(a.ts),
        )[0] ?? null);
  const [verification, setVerification] = useState<string>("Not checked");
  const [verified, setVerified] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  }

  const payload = (record?.payload ?? {}) as {
    ipId?: string;
    docHash?: string;
  };
  const certificateId = record
    ? `CERT-${record.txid.slice(2, 14).toUpperCase()}`
    : null;

  const details: DetailRow[] = [
    {
      label: "Certificate ID",
      value: certificateId ? shortHash(certificateId, 12, 6) : "Pending",
      copy: certificateId ?? undefined,
    },
    {
      label: "Signer DID",
      value: record ? shortHash(record.from, 14, 6) : "Pending",
      copy: record?.from,
    },
    {
      label: "IP ID",
      value: payload.ipId ? shortHash(payload.ipId, 8, 6) : "Pending",
      copy: payload.ipId,
    },
    {
      label: "Transaction",
      value: record ? shortHash(record.txid, 14, 8) : "Pending",
      copy: record?.txid,
    },
    {
      label: "Document hash",
      value: payload.docHash ? shortHash(payload.docHash, 14, 8) : "—",
      copy: payload.docHash,
    },
    {
      label: "Chain height",
      value: record?.block ? String(record.block) : "Pending confirmation",
    },
    {
      label: "Confirmations",
      value: String(record?.confirmations ?? 0),
    },
  ];

  async function verify() {
    if (!record) {
      setVerification("Not found");
      setVerified(false);
      toast.show("Record not found in the local ledger.", "error");
      return;
    }
    setChecking(true);
    try {
      if (isBackendLive) {
        // Ask the chain relay, not the local projection cache.
        const result = await chainTransactionStatus(record.txid);
        const status = String(result.status ?? "unknown");
        const confirmed = ["confirmed", "final", "finalized", "settled"].includes(
          status.toLowerCase(),
        );
        setVerification(status);
        setVerified(confirmed);
        toast.show(
          confirmed
            ? `Verified on chain · ${status}`
            : `Chain status: ${status}`,
          confirmed ? "success" : "error",
        );
        return;
      }

      const result = await chainService.getTransactionStatus(record.txid);
      if (result.found) {
        setVerification(
          `${result.status} · ${result.confirmations} confirmations`,
        );
        setVerified(true);
        toast.show(
          `Verified on chain · ${result.confirmations} confirmations`,
          "success",
        );
      } else {
        setVerification("Not found");
        setVerified(false);
        toast.show("Record not found on the ledger.", "error");
      }
    } catch {
      setVerification("Check failed");
      setVerified(false);
      toast.show("Could not reach the ledger. Try again.", "error");
    } finally {
      setChecking(false);
    }
  }

  async function copyRow(row: DetailRow) {
    if (!row.copy) return;
    await Clipboard.setStringAsync(row.copy);
    toast.show(`${row.label} copied.`, "info");
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {/* App bar */}
      <View
        className="flex-row items-center border-b"
        style={{
          height: 64,
          paddingHorizontal: 20,
          backgroundColor: colors.background,
          borderBottomColor: "rgba(80,69,52,0.2)",
        }}
      >
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          className="items-center justify-center"
          style={{ width: 32, height: 32, marginRight: 12 }}
        >
          <ChevronLeft size={22} color={colors.muted} strokeWidth={2} />
        </Pressable>
        <Text className="text-sm font-semibold text-text">Certificate</Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Intro */}
        <Text className="font-display text-3xl font-semibold text-text">
          Cryptographic certificate
        </Text>
        <Text className="mt-1.5 text-sm leading-5 text-muted">
          Independently verify immutable ownership and timestamp anchors.
        </Text>

        {!record ? (
          <View className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
            <Text className="text-sm font-semibold text-primary">
              No anchored claim found
            </Text>
            <Text className="mt-1 text-xs leading-5 text-muted">
              This certificate has no matching IP registration in the current
              ledger cache. Publish the record or refresh the ledger first.
            </Text>
          </View>
        ) : null}

        {/* Status card */}
        <View
          className="rounded-2xl border bg-surface"
          style={{
            marginTop: 24,
            padding: 16,
            borderColor: "rgba(157,143,122,0.25)",
          }}
        >
          <View className="flex-row items-center justify-between">
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text className="text-xs uppercase tracking-wider text-muted">
                Verification
              </Text>
              <Text className="mt-1 text-sm text-text" numberOfLines={1}>
                {verification}
              </Text>
            </View>
            <ChainStatusBadge
              status={verified ? "confirmed" : (record?.status ?? "pending")}
            />
          </View>

          <View style={{ marginTop: 16 }}>
            <Button
              label={checking ? "Checking…" : "Verify on ledger"}
              disabled={checking}
              onPress={() => {
                void verify();
              }}
            />
          </View>
        </View>

        {/* Details card */}
        <View className="mt-2 mb-2 flex-row items-baseline justify-between">
          <Text className="ml-1 mt-6 text-xs font-medium uppercase tracking-wider text-muted">
            On-chain details
          </Text>
          <Text className="mt-6 text-xs text-muted">Tap to copy</Text>
        </View>

        <View
          className="overflow-hidden rounded-2xl border bg-surface"
          style={{ borderColor: "rgba(157,143,122,0.25)" }}
        >
          {details.map((row, idx) => {
            const isLast = idx === details.length - 1;
            const canCopy = Boolean(row.copy);
            return (
              <Pressable
                key={row.label}
                onPress={() => copyRow(row)}
                disabled={!canCopy}
                accessibilityRole={canCopy ? "button" : undefined}
                accessibilityLabel={canCopy ? `Copy ${row.label}` : undefined}
                className="active:bg-black/5"
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderBottomWidth: isLast ? 0 : 1,
                  borderBottomColor: "rgba(157,143,122,0.15)",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <Text className="text-xs uppercase tracking-wider text-muted">
                  {row.label}
                </Text>
                <Text
                  className="text-sm text-text"
                  style={{
                    fontVariant: ["tabular-nums"],
                    flexShrink: 1,
                    textAlign: "right",
                  }}
                  numberOfLines={1}
                >
                  {row.value}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          className="mt-6 text-center text-xs text-muted"
          style={{ letterSpacing: 0.3 }}
        >
          Records are immutable once anchored to the ledger.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                            SpaceAccessScreen                               */
/* -------------------------------------------------------------------------- */
export function SpaceAccessScreen() {
  const [mirror, setMirror] = useState(false);
  const activeDid = useAuthStore((s) => s.activeDid);
  const records = useLedgerStore((s) => s.records);

  const access = records
    .filter(
      (r) =>
        r.type === "space-access" &&
        (r.payload as { spaceId: string }).spaceId === "space-aqualoop" &&
        r.status === "confirmed",
    )
    .some((r) => {
      const payload = r.payload as { did: string; access: string };
      return payload.did === activeDid && payload.access !== "revoked";
    });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Project Enclave Space"
          subtitle="Encrypted collaborative workspace with hardware-sealed access."
        />

        {access ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 16,
              gap: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 14,
                    color: colors.text,
                  }}
                >
                  Mirror Encrypted Copy to Cloud
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_400Regular",
                    fontSize: 12,
                    color: colors.muted,
                    marginTop: 2,
                  }}
                >
                  Store client-side encrypted backup in connected Drive
                </Text>
              </View>
              <Switch
                value={mirror}
                onValueChange={setMirror}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 20,
              gap: 8,
            }}
          >
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 18,
                color: colors.text,
              }}
            >
              Access Not Granted
            </Text>
            <Text
              style={{
                fontFamily: "Inter_400Regular",
                fontSize: 13,
                color: colors.muted,
              }}
            >
              Your sovereign identity does not have active cryptographic
              clearance for this enclave workspace.
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                                WalletScreen                                */
/* -------------------------------------------------------------------------- */
export function WalletScreen() {
  const [request, setRequest] = useState(false);
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 64,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Header
          title="Sovereign Wallet"
          subtitle="Non-custodial balance inspection and verifiable payment requests."
        />

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 20,
            gap: 16,
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: "Inter_500Medium",
                fontSize: 12,
                color: colors.muted,
                textTransform: "uppercase",
              }}
            >
              Read-Only Wallet Balance
            </Text>
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 32,
                color: colors.text,
                marginTop: 4,
              }}
            >
              2,450 BIG
            </Text>
          </View>

          <Button
            label="Open external wallet"
            onPress={() => {
              void walletService
                .openWallet({
                  address: activeDid,
                  token: "BIG",
                  amount: 0,
                  memo: "Open IDIF wallet",
                })
                .then((res) => {
                  toast.show(
                    res.opened
                      ? "External wallet application opened."
                      : "Simulated non-custodial wallet.",
                    "info",
                  );
                })
                .catch((err) => {
                  toast.show(
                    err instanceof Error
                      ? err.message
                      : "Failed to open wallet",
                    "error",
                  );
                });
            }}
          />

          <Button
            label={request ? "Hide payment QR" : "Generate payment QR"}
            variant="secondary"
            onPress={() => setRequest(!request)}
          />

          {request ? (
            <View style={{ alignItems: "center", paddingTop: 12, gap: 10 }}>
              <View
                style={{
                  padding: 12,
                  backgroundColor: "#FFFFFF",
                  borderRadius: 12,
                }}
              >
                <QRCode
                  value={`idif:payment-request:${activeDid}`}
                  size={160}
                  backgroundColor="#FFFFFF"
                />
              </View>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: colors.muted,
                  textAlign: "center",
                }}
              >
                Payment request QR for your sovereign DID:{" "}
                {activeDid.slice(0, 16)}…
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 NoCashOut                                  */
/* -------------------------------------------------------------------------- */
export function NoCashOut() {
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        gap: 8,
      }}
    >
      <Text
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 15,
          color: colors.text,
        }}
      >
        Funds Received
      </Text>
      <Text
        style={{
          fontFamily: "Inter_400Regular",
          fontSize: 13,
          color: colors.muted,
          lineHeight: 18,
        }}
      >
        Payments transfer directly to the creator’s wallet. This record includes
        confirmed settlements only.
      </Text>
      <Text
        style={{
          fontFamily: "Inter_600SemiBold",
          fontSize: 14,
          color: colors.text,
          marginTop: 4,
        }}
      >
        Open Atlas · 500 BIG · Confirmed
      </Text>
    </View>
  );
}

export default DesignScreen;
