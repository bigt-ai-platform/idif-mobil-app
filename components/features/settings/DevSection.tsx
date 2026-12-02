import { T } from '@/components/ui/T';
import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import {
  useSettingsStore,
  SettlementFailureReason,
} from "../../../store/settingsStore";
import { useLedgerStore } from "../../../store/ledgerStore";
import { seedLedger } from "../../../data/seedLedger";
import {
  fastForward,
  resetClock,
  getClockOffsetMs,
} from "../../../utils/clock";
import { useT } from "@/hooks/useT";
import { useRouter } from "expo-router";
import { DEV_TOOLS_ENABLED } from "@/constants/config";
import { SettingsGroup } from "./SettingsGroup";
import { SwitchRow } from "./SwitchRow";
import { Icon } from "../../ui/Icon";
import { FastForward, RotateCcw, AlertTriangle, Layers, Trash2, Languages } from "lucide-react-native";

export function DevSection() {
  if (!DEV_TOOLS_ENABLED) return null;
  return <DevSectionBody />;
}

function DevSectionBody() {
  const { t } = useT();
  const {
    simulateFailure,
    setSimulateFailure,
    settlementFailureReason,
    setSettlementFailureReason,
    pseudoGermanEnabled,
    setPseudoGermanEnabled,
    resetLocalData,
  } = useSettingsStore();
  const router = useRouter();
  const replaceLedger = useLedgerStore((s) => s.replace);
  const setDemoDataEnabled = useSettingsStore((s) => s.setDemoDataEnabled);

  const [offsetDays, setOffsetDays] = useState(
    Math.round(getClockOffsetMs() / (1000 * 60 * 60 * 24)),
  );

  const handleFastForward = (days: number) => {
    fastForward(days);
    setOffsetDays((prev) => prev + days);
  };

  const handleResetClock = () => {
    resetClock();
    setOffsetDays(0);
  };

  const handleResetLedger = () => {
    Alert.alert(
      t("settings.resetLedgerTitle", "Reset Ledger?"),
      t(
        "settings.resetLedgerMsg",
        "This will restore the ledger to default seed records.",
      ),
      [
        { text: t("common.cancel", "Cancel"), style: "cancel" },
        {
          text: t("settings.confirmReset", "Reset to Seed"),
          style: "destructive",
          onPress: () => {
            setDemoDataEnabled(true);
            replaceLedger(seedLedger);
          },
        },
      ],
    );
  };

  const failureReasons: SettlementFailureReason[] = [
    "none",
    "insufficient_funds",
    "timeout",
    "wrong_amount",
    "wrong_recipient",
  ];

  return (
    <SettingsGroup title={t("settings.developerTools", "Developer Tools")}>
      <SwitchRow
        icon={AlertTriangle}
        label={t("settings.simulateFailure", "Inject Chain / Wallet Failure")}
        subtitle={t(
          "settings.simulateFailureDesc",
          "Causes anchors and wallet payments to reject",
        )}
        value={simulateFailure}
        onValueChange={setSimulateFailure}
      />

      {simulateFailure && (
        <View className="p-4 bg-[#1D1A16] border-t border-[#35302A]">
          <Text className="text-[#A39B8F] text-xs font-semibold mb-2">
            {t("settings.failureReason", "Failure Reason")}
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {failureReasons.map((reason) => (
              <TouchableOpacity
                key={reason}
                onPress={() => setSettlementFailureReason(reason)}
                className={`px-2.5 py-1.5 rounded-lg border ${
                  settlementFailureReason === reason
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-[#25211B] border-[#35302A]"
                }`}
              >
                <Text
                  className={`text-[11px] font-mono capitalize ${
                    settlementFailureReason === reason
                      ? "text-primary/90 font-bold"
                      : "text-[#A39B8F]"
                  }`}
                >
                  {reason.replace("_", " ")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View className="p-4 border-t border-[#35302A]">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2">
            <Icon icon={FastForward} size={16} color="#E0A01B" />
            <Text className="text-white text-sm font-medium">
              {t("settings.fastForwardClock", "Fast-Forward Virtual Clock")}
            </Text>
          </View>
          <Text className="text-primary/90 text-xs font-mono">
            +{offsetDays}d
          </Text>
        </View>
        <Text className="text-[#A39B8F] text-xs mb-3">
          {t(
            "settings.clockHint",
            "Advances subscription expirations, payment request due dates, and campaign timers.",
          )}
        </Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            onPress={() => handleFastForward(7)}
            className="flex-1 py-2 rounded-lg bg-[#1D1A16] border border-[#35302A] items-center"
          >
            <Text className="text-white text-xs font-semibold"><T k="auto.ff923c8870">{"+7 Days"}</T></Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleFastForward(30)}
            className="flex-1 py-2 rounded-lg bg-[#1D1A16] border border-[#35302A] items-center"
          >
            <Text className="text-white text-xs font-semibold"><T k="auto.efe0c00974">{"+30 Days"}</T></Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleResetClock}
            className="px-3 py-2 rounded-lg bg-[#1D1A16] border border-[#35302A] items-center"
          >
            <Icon icon={RotateCcw} size={14} color="#A39B8F" />
          </TouchableOpacity>
        </View>
      </View>

      <SwitchRow
        icon={Languages}
        label="Pseudo-German Mode (+40% text)"
        subtitle="Pads all translated strings by 40% to verify layout on small screens"
        value={pseudoGermanEnabled}
        onValueChange={setPseudoGermanEnabled}
      />

      <TouchableOpacity
        onPress={() => router.push('/dev/state-gallery' as any)}
        className="p-4 border-t border-[#35302A] flex-row items-center justify-between active:bg-[#1D1A16]"
      >
        <View className="flex-row items-center gap-2">
          <Icon icon={Layers} size={16} color="#FFBB39" />
          <Text className="text-white text-sm font-medium"><T k="auto.b933b20e32">{"State Gallery (Audit Preview)"}</T></Text>
        </View>
        <Text className="text-primary text-xs font-semibold"><T k="auto.6f4789b025">{"Open →"}</T></Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.push("/safety/moderation-dev" as any)}
        className="p-4 border-t border-[#35302A] flex-row items-center justify-between active:bg-[#1D1A16]"
      >
        <View className="flex-row items-center gap-2">
          <Icon icon={AlertTriangle} size={16} color="#FFBB39" />
          <Text className="text-white text-sm font-medium">
            {t("moderation.queueTitle", "Moderation queue (dev)")}
          </Text>
        </View>
        <Text className="text-primary text-xs font-semibold"><T k="auto.6f4789b025">{"Open →"}</T></Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={async () => {
          Alert.alert(
            "Reset Local Data?",
            "This will clear local AsyncStorage keys (drafts, AI activity, hidden items).",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Reset",
                style: "destructive",
                onPress: async () => {
                  await resetLocalData();
                  Alert.alert("Success", "Local store data reset to defaults.");
                },
              },
            ]
          );
        }}
        className="p-4 border-t border-[#35302A] flex-row items-center justify-between active:bg-[#1D1A16]"
      >
        <Text className="text-amber-400 text-sm font-semibold"><T k="auto.9675a2a176">{"Reset Local Store Data"}</T></Text>
        <Icon icon={Trash2} size={16} color="#FFBB39" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={handleResetLedger}
        className="p-4 border-t border-[#35302A] flex-row items-center justify-between active:bg-[#1D1A16]"
      >
        <Text className="text-rose-400 text-sm font-semibold">
          {t("settings.resetLedger", "Reset Ledger to Seed Data")}
        </Text>
        <Icon icon={RotateCcw} size={16} color="#F43F5E" />
      </TouchableOpacity>
    </SettingsGroup>
  );
}
