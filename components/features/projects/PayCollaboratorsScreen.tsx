import React, { useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  ShieldCheck,
  DollarSign,
  Users,
  Award,
  Lock,
  Send,
} from "lucide-react-native";
import { Screen } from "@/components/ui/Screen";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { PersonRow } from "@/components/ui/PersonRow";
import { chainService } from "@/services/chainService";
import { useAuthStore } from "@/store/authStore";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks";

interface PayeeItem {
  did: string;
  name: string;
  hours: number;
  rate: number;
  selected: boolean;
}

export default function PayCollaboratorsScreen(): React.JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    returnTo?: string;
    projectId?: string;
  }>();
  const { t } = useT();
  const toast = useToast();
  const activeDid = useAuthStore((s) => s.activeDid);

  const handleBack = () => {
    if (params.returnTo) {
      router.replace(params.returnTo as any);
    } else if (params.projectId) {
      router.replace(`/(tabs)/projects/${params.projectId}` as any);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/projects");
    }
  };

  const [filter, setFilter] = useState<"all" | "unpaid" | "settled">("unpaid");
  const [busy, setBusy] = useState(false);

  const [payees, setPayees] = useState<PayeeItem[]>([
    {
      did: "did:idif:elena-vance-crypto",
      name: "Elena Vance",
      hours: 38.5,
      rate: 110,
      selected: true,
    },
    {
      did: "did:idif:marcus-thorne-mesh",
      name: "Marcus Thorne",
      hours: 32.0,
      rate: 105,
      selected: true,
    },
    {
      did: "did:idif:talia-osei-invest",
      name: "Talia Osei",
      hours: 23.5,
      rate: 95,
      selected: true,
    },
    {
      did: "did:idif:ada-okoye-lead",
      name: "Ada Okoye",
      hours: 48.0,
      rate: 120,
      selected: false,
    },
  ]);

  const toggleSelect = (did: string) => {
    setPayees((prev) =>
      prev.map((p) => (p.did === did ? { ...p, selected: !p.selected } : p)),
    );
  };

  const selectedTotal = payees
    .filter((p) => p.selected)
    .reduce((acc, curr) => acc + curr.hours * curr.rate, 0);

  const handleDisburse = async () => {
    const selectedPayees = payees.filter((p) => p.selected);
    if (selectedPayees.length === 0) {
      toast.show("Select at least one collaborator to disburse payment", "error");
      return;
    }
    setBusy(true);
    try {
      for (const payee of selectedPayees) {
        await chainService.anchor(
          "payout",
          {
            projectId: "project-aqualoop",
            toDid: payee.did,
            amount: payee.hours * payee.rate,
            token: "IDIF",
            worklogIds: ["worklog-01"],
            txRef: `tx-disburse-${Date.now()}-${payee.did.slice(-4)}`,
            settlementVerified: true,
          },
          { from: activeDid, to: payee.did },
        );
      }
      toast.show(
        `✦ ${selectedPayees.length} payment${selectedPayees.length > 1 ? "s" : ""} anchored to ledger successfully`,
        "success",
      );
      router.back();
    } catch (e) {
      toast.show(
        e instanceof Error ? e.message : "Disbursement failed — please try again",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between mb-4">
        <Pressable
          onPress={handleBack}
          className="p-2 -ml-2 rounded-full active:opacity-75"
        >
          <ArrowLeft size={22} color="#E9E1D8" />
        </Pressable>
        <Text className="font-display text-base font-semibold text-text">
          {t("collaboration.disburse")}
        </Text>
        <ShieldCheck size={20} color="#61DE97" />
      </View>

      {/* Escrow Balance Card */}
      <View className="p-4 rounded-xl bg-surface-container-low border border-border/80 mb-4">
        <View className="flex-row items-center justify-between pb-2 border-b border-border/40">
          <Text className="text-xs uppercase tracking-wider text-muted font-medium">
            {t("collaboration.escrowBalance")}
          </Text>
          <View className="flex-row items-center gap-1">
            <Lock size={12} color="#61DE97" />
            <Text className="text-[11px] text-primary">ERC-4337 Multi-Sig</Text>
          </View>
        </View>

        <View className="flex-row items-baseline gap-2 mt-3">
          <Text className="font-display text-3xl font-bold text-primary">
            18,500
          </Text>
          <Text className="text-sm font-semibold text-primary">IDIF</Text>
          <Text className="text-xs text-muted">(~$18,500 USD)</Text>
        </View>

        <View className="mt-3 pt-2 border-t border-border/40">
          <View className="flex-row justify-between text-xs text-muted mb-1">
            <Text className="text-caption text-muted">
              Cycle Logged: 142.0h
            </Text>
            <Text className="text-caption text-text font-medium">
              Selected: {selectedTotal.toLocaleString()} IDIF
            </Text>
          </View>
          <View className="h-2 rounded-full bg-surface-container-highest overflow-hidden">
            <View className="h-full rounded-full bg-gradient-to-r bg-primary w-4/5" />
          </View>
        </View>
      </View>

      <View className="mb-3">
        <SegmentedControl<"unpaid" | "all" | "settled">
          options={[
            { key: "unpaid", label: "Pending Approval" },
            { key: "all", label: "All Roster" },
            { key: "settled", label: "Settled" },
          ]}
          selected={filter}
          onChange={setFilter}
        />
      </View>

      {/* Payee Selection List */}
      <View className="gap-2 mb-6">
        {payees.map((payee) => {
          const payoutAmount = payee.hours * payee.rate;
          return (
            <Pressable
              key={payee.did}
              onPress={() => toggleSelect(payee.did)}
              className={`p-3.5 rounded-card border flex-row items-center justify-between active:opacity-80 ${
                payee.selected
                  ? "bg-primary/10 border-primary/50"
                  : "bg-surface-container border-border/60"
              }`}
            >
              <View className="flex-1">
                <Text className="text-sm font-semibold text-text">
                  {payee.name}
                </Text>
                <Text className="text-caption text-muted mt-0.5">
                  {payee.hours}h logged · {payee.rate} IDIF/hr
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-sm font-bold text-primary">
                  {payoutAmount.toLocaleString()} IDIF
                </Text>
                <View
                  className={`mt-1 px-2 py-0.5 rounded-full ${
                    payee.selected ? "bg-primary/20" : "bg-surface-variant"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      payee.selected ? "text-primary" : "text-muted"
                    }`}
                  >
                    {payee.selected ? "Selected" : "Include"}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Disburse CTA Button */}
      <Pressable
        onPress={handleDisburse}
        disabled={busy || selectedTotal === 0}
        className="h-12 rounded-btn bg-primary items-center justify-center flex-row gap-2 active:opacity-80 disabled:opacity-50"
      >
        <DollarSign size={18} color="#432C00" />
        <Text className="font-semibold text-sm text-on-primary">
          {busy
            ? "Authorizing Transfer..."
            : `${t("collaboration.executeDisbursement")} (${selectedTotal.toLocaleString()} IDIF)`}
        </Text>
      </Pressable>
    </Screen>
  );
}
