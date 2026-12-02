import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Switch } from "react-native";
import { useRouter } from "expo-router";
import { Screen } from "@/components/ui";
import {
  useSettingsStore,
  type SettlementFailureReason,
} from "@/store/settingsStore";
import { fastForward, resetClock, getClockOffsetMs } from "@/utils/clock";
import { useT } from "@/hooks/useT";
import { APP_LOCALES, LOCALE_META } from "@/constants/config";
import { DevOnly } from "@/components/features/dev/DevOnly";

export default function SettingsScreen(): React.JSX.Element {
  return (
    <DevOnly>
      <LegacySettingsScreen />
    </DevOnly>
  );
}

function LegacySettingsScreen(): React.JSX.Element {
  const router = useRouter();
  const { t } = useT();

  const simulateFailure = useSettingsStore((s) => s.simulateFailure);
  const setSimulateFailure = useSettingsStore((s) => s.setSimulateFailure);
  const failureReason = useSettingsStore((s) => s.settlementFailureReason);
  const setFailureReason = useSettingsStore(
    (s) => s.setSettlementFailureReason,
  );
  const previewEscrow = useSettingsStore((s) => s.previewEscrow);
  const setPreviewEscrow = useSettingsStore((s) => s.setPreviewEscrow);
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);

  const [, setTick] = useState(0);
  const offsetDays = Math.round(getClockOffsetMs() / (1000 * 60 * 60 * 24));

  const failureReasons: SettlementFailureReason[] = [
    "none",
    "insufficient_funds",
    "timeout",
    "wrong_amount",
    "wrong_recipient",
  ];

  return (
    <Screen padded={false} className="flex-1 bg-stone-950">
      <View className="px-4 py-3 bg-stone-950 border-b border-stone-800 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="mr-3 min-h-[44px] justify-center px-1"
        >
          <Text className="text-primary/90 font-bold text-sm">
            ← {t("common.back", "Back")}
          </Text>
        </TouchableOpacity>
        <Text className="text-lg font-bold text-white"><T k="auto.6fd8cf152f">{"Settings & Dev Tools"}</T></Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        {/* Language Selection */}
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2"><T k="auto.771530eedd">{"Language / Sprache / 语言"}</T></Text>
        <View className="flex-row flex-wrap gap-2 mb-6">
          {APP_LOCALES.map((lang) => (
            <TouchableOpacity
              key={lang}
              onPress={() => setLocale(lang)}
              className={`px-4 py-3 rounded-xl border items-center justify-center min-h-[44px] ${
                locale === lang
                  ? "bg-amber-500/20 border-amber-500"
                  : "bg-stone-900 border-stone-800"
              }`}
            >
              <Text
                className={`text-sm font-bold ${locale === lang ? "text-primary/90" : "text-stone-300"}`}
              >
                {LOCALE_META[lang].nativeName}
              </Text>
              <Text className="text-[10px] text-stone-500 mt-0.5">
                {LOCALE_META[lang].name} · {lang.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Time Travel / Fast Forward */}
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1"><T k="auto.f4fe06910b">{"Fast-Forward Time (Deterministic Clock)"}</T></Text>
        <Text className="text-xs text-stone-400 mb-2">
          Current virtual-clock offset: +{offsetDays} days. Used for deadline
          testing and auto-closing.
        </Text>
        <View className="flex-row gap-2 mb-2">
          {[1, 7, 30].map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => {
                fastForward(d);
                setTick((v) => v + 1);
              }}
              className="flex-1 py-2.5 rounded-xl bg-stone-900 border border-stone-800 items-center justify-center min-h-[44px]"
            >
              <Text className="text-xs font-bold text-primary/90">
                +{d} Day{d > 1 ? "s" : ""}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => {
              resetClock();
              setTick((v) => v + 1);
            }}
            className="flex-1 py-2.5 rounded-xl bg-stone-900 border border-stone-700 items-center justify-center min-h-[44px]"
          >
            <Text className="text-xs font-bold text-stone-300"><T k="auto.44c57abd88">{"Reset"}</T></Text>
          </TouchableOpacity>
        </View>

        {/* Failure Injection */}
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mt-5 mb-2"><T k="auto.c582eee637">{"Settlement Test Fixtures"}</T></Text>
        <View className="p-4 rounded-xl bg-stone-900 border border-stone-800 mb-4">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-sm font-semibold text-white"><T k="auto.063d6269a0">{"Force Settlement Failure"}</T></Text>
            <Switch
              value={simulateFailure}
              onValueChange={setSimulateFailure}
              trackColor={{ false: "#292524", true: "#E0A01B" }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Text className="text-xs text-stone-400 mb-2"><T k="auto.7a319d6c32">{"Configured Failure Reason:"}</T></Text>
          <View className="flex-row gap-1.5 flex-wrap">
            {failureReasons.map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setFailureReason(r)}
                className={`px-3 py-1.5 rounded-lg border min-h-[36px] justify-center ${
                  failureReason === r
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-stone-950 border-stone-800"
                }`}
              >
                <Text
                  className={`text-xs ${failureReason === r ? "text-primary/90 font-bold" : "text-stone-400"}`}
                >
                  {r}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Escrow Preview Dev Flag */}
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2"><T k="auto.51316010db">{"Milestone Escrow Preview"}</T></Text>
        <View className="p-4 rounded-xl bg-stone-900 border border-stone-800 flex-row justify-between items-center mb-4">
          <View className="flex-1 mr-3">
            <Text className="text-sm font-semibold text-white"><T k="auto.ef26afeb92">{"Preview Escrow Screens"}</T></Text>
            <Text className="text-xs text-stone-400"><T k="auto.6e002f70aa">{"Preview Approve, Release, and Refund modal sheets (normally hidden when ESCROW_ENABLED is false)."}</T></Text>
          </View>
          <Switch
            value={previewEscrow}
            onValueChange={setPreviewEscrow}
            trackColor={{ false: "#292524", true: "#E0A01B" }}
            thumbColor="#FFFFFF"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
