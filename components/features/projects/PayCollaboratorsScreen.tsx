import { T } from '@/components/ui/T';
import React, { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  ShieldCheck,
  DollarSign,
  Lock,
} from "lucide-react-native";
import { Screen } from "@/components/ui/Screen";
import { chainService } from "@/services/chainService";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { useT } from "@/hooks/useT";
import { useToast } from "@/hooks";
import { PERSON_DIRECTORY } from "@/utils/search";

interface PayeeItem {
  did: string;
  name: string;
  hours: number;
  rate: number;
  worklogIds: string[];
}

const DEFAULT_RATE = 100; // BIG/hr reference; the owner confirms before signing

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

  const [busy, setBusy] = useState(false);
  const [rate, setRate] = useState(String(DEFAULT_RATE));
  const [selection, setSelection] = useState<Record<string, boolean>>({});
  const rateValue = Math.max(0, Number(rate) || 0);

  const state = useIdifState();
  const requestedProject = params.projectId ?? "";
  const project =
    state.projects.find(
      (entry) =>
        entry.id === requestedProject || entry.groupId === requestedProject,
    ) ?? state.projects.find((entry) => entry.ownerDid === activeDid);
  const projectId = project?.id ?? requestedProject;

  // Payees come from worklogs that are actually in the project ledger, not a
  // Payouts stay unverified until the chain confirms a transfer.
  const payees = useMemo<PayeeItem[]>(() => {
    const byDid = new Map<string, { hours: number; worklogIds: string[] }>();
    for (const log of state.worklogs) {
      if (log.payload.projectId !== projectId) continue;
      if (log.payload.status === "settled") continue;
      const did = log.payload.memberDid || log.from;
      const entry = byDid.get(did) ?? { hours: 0, worklogIds: [] };
      entry.hours += log.payload.hours;
      entry.worklogIds.push(log.txid);
      byDid.set(did, entry);
    }
    return [...byDid.entries()].map(([did, entry]) => ({
      did,
      name: PERSON_DIRECTORY.find((person) => person.did === did)?.name ?? did,
      hours: Math.round(entry.hours * 10) / 10,
      rate: rateValue,
      worklogIds: entry.worklogIds,
    }));
  }, [projectId, rateValue, state.worklogs]);

  const isSelected = (did: string) => selection[did] !== false;
  const toggleSelect = (did: string) =>
    setSelection((prev) => ({ ...prev, [did]: !isSelected(did) }));

  const selectedPayees = payees.filter((payee) => isSelected(payee.did));
  const selectedTotal = selectedPayees.reduce(
    (acc, curr) => acc + curr.hours * curr.rate,
    0,
  );
  const cycleHours = payees.reduce((acc, curr) => acc + curr.hours, 0);

  const handleDisburse = async () => {
    if (!projectId) {
      toast.show("Open this screen from a project to record payouts.", "error");
      return;
    }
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
            projectId,
            toDid: payee.did,
            amount: payee.hours * payee.rate,
            token: "BIG",
            worklogIds: payee.worklogIds,
            txRef: "",
            settlementVerified: false,
          },
          { from: activeDid, to: projectId },
        );
      }
      toast.show(
        `${selectedPayees.length} payout${selectedPayees.length > 1 ? "s" : ""} recorded — pending settlement verification.`,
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

      {/* Work summary */}
      <View className="p-4 rounded-xl bg-surface-container-low border border-border/80 mb-4">
        <View className="flex-row items-center justify-between pb-2 border-b border-border/40">
          <Text className="text-xs uppercase tracking-wider text-muted font-medium">
            {t("collaboration.escrowBalance", "Project payouts")}
          </Text>
          <View className="flex-row items-center gap-1">
            <Lock size={12} color="#61DE97" />
            <Text className="text-[11px] text-primary">
              {project?.title ?? "Project"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-baseline gap-2 mt-3">
          <Text className="font-display text-3xl font-bold text-primary">
            {selectedTotal.toLocaleString()}
          </Text>
          <Text className="text-sm font-semibold text-primary"><T k="auto.dc01deceac">{"BIG"}</T></Text>
          <Text className="text-xs text-muted"><T k="auto.f284cbf87b">{"selected for payout"}</T></Text>
        </View>

        <View className="mt-3 pt-2 border-t border-border/40 gap-2">
          <Text className="text-caption text-muted">
            Unsettled: {cycleHours.toFixed(1)}h
          </Text>
          <View className="flex-row items-center justify-between">
            <Text className="text-xs text-muted"><T k="auto.d6b131cb9a">{"Rate (BIG / hour)"}</T></Text>
            <TextInput
              value={rate}
              onChangeText={setRate}
              keyboardType="decimal-pad"
              placeholder="100"
              placeholderTextColor="#78716C"
              className="w-24 rounded-lg border border-border/60 bg-surface px-3 py-1.5 text-right text-sm text-text"
            />
          </View>
        </View>
      </View>

      <View className="mb-3">
        <Text className="text-xs font-medium text-muted"><T k="auto.5150730c97">{"Unsettled worklogs are listed below. Payouts are recorded as pending until a transfer is verified on chain."}</T></Text>
      </View>

      {/* Payee Selection List */}
      <View className="gap-2 mb-6">
        {payees.length === 0 ? (
          <View className="p-4 rounded-card bg-surface-container border border-border/60">
            <Text className="text-sm text-text font-medium"><T k="auto.50b7aa1205">{"No unsettled worklogs for this project."}</T></Text>
            <Text className="text-xs text-muted mt-1"><T k="auto.7c9572ff1b">{"Collaborators must log hours before a payout can be recorded."}</T></Text>
          </View>
        ) : null}
        {payees.map((payee) => {
          const payoutAmount = payee.hours * payee.rate;
          const selected = isSelected(payee.did);
          return (
            <Pressable
              key={payee.did}
              onPress={() => toggleSelect(payee.did)}
              className={`p-3.5 rounded-card border flex-row items-center justify-between active:opacity-80 ${
                selected
                  ? "bg-primary/10 border-primary/50"
                  : "bg-surface-container border-border/60"
              }`}
            >
              <View className="flex-1">
                <Text className="text-sm font-semibold text-text">
                  {payee.name}
                </Text>
                <Text className="text-caption text-muted mt-0.5">
                  {payee.hours}h logged · {payee.rate} BIG/hr
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-sm font-bold text-primary">
                  {payoutAmount.toLocaleString()} BIG
                </Text>
                <View
                  className={`mt-1 px-2 py-0.5 rounded-full ${
                    selected ? "bg-primary/20" : "bg-surface-variant"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      selected ? "text-primary" : "text-muted"
                    }`}
                  >
                    {selected ? "Selected" : "Include"}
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
