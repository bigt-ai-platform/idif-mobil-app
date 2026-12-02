import { T } from '@/components/ui/T';
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { ShieldCheck, ChevronLeft } from "lucide-react-native";
import { Screen, Button, Card, ChainStatusBadge } from "@/components/ui";
import { useLedgerStore } from "@/store/ledgerStore";
import { chainService } from "@/services/chainService";
import { buildState } from "@/domain/projectors";
import { useToast } from "@/hooks";
import { DevOnly } from "@/components/features/dev/DevOnly";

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

function LedgerAppBar({ onBack }: { onBack: () => void }) {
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
          ><T k="auto.1aa2f31ee7">{"Ledger"}</T></Text>
        </View>
      </View>
    </View>
  );
}

function shortHash(hash: string, head = 8, tail = 6) {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

export default function LedgerDebugScreen() {
  return (
    <DevOnly>
      <LedgerDebugScreenContent />
    </DevOnly>
  );
}

function LedgerDebugScreenContent() {
  const router = useRouter();
  const toast = useToast();
  const records = useLedgerStore((s) => s.records);
  const [rebuilding, setRebuilding] = useState(false);

  const ordered = useMemo(() => records.slice().reverse(), [records]);

  function goBack() {
    router.replace("/(tabs)/profile");
  }

  async function rebuild() {
    if (rebuilding) return;
    setRebuilding(true);
    try {
      const current = useLedgerStore.getState().records;
      const before = JSON.stringify(buildState(current));

      useLedgerStore
        .getState()
        .replace(current.map((record) => ({ ...record })));

      const result = await chainService.rebuild();
      const after = JSON.stringify(
        buildState(useLedgerStore.getState().records),
      );

      const identical =
        before === after && JSON.stringify(result.state) === after;

      toast.show(
        identical
          ? "Ledger rebuilt — state identical"
          : "Ledger rebuilt — state changed",
        identical ? "success" : "info",
      );
    } catch {
      toast.show("Rebuild failed — unable to replay records", "error");
    } finally {
      setRebuilding(false);
    }
  }

  return (
    <Screen padded={false} scroll={false}>
      <LedgerAppBar onBack={goBack} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        {/* Intro */}
        <View style={{ marginBottom: 24 }}>
          <Text className="font-display text-3xl font-semibold text-text"><T k="ledger.title">{"Record ledger"}</T></Text>
          <Text className="mt-1.5 text-sm leading-5 text-muted"><T k="auto.e3f6cf0ead">{"Append-only signed records. Rejected entries stay visible for debugging but never affect projected state."}</T></Text>
        </View>

        {/* Rebuild action */}
        <View
          className="rounded-2xl border border-border/50 bg-surface"
          style={{ padding: 16, marginBottom: 24 }}
        >
          <View className="flex-row items-center justify-between">
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text className="text-base text-text"><T k="ledger.rebuild">{"Rebuild from ledger"}</T></Text>
              <Text className="mt-0.5 text-xs text-muted"><T k="auto.d549b3b70c">{"Replay every record and compare the projected state."}</T></Text>
            </View>
            {rebuilding ? <ActivityIndicator color={colors.primary} /> : null}
          </View>

          <View style={{ marginTop: 14 }}>
            <Button
              label={rebuilding ? "Rebuilding…" : "Rebuild now"}
              variant="primary"
              disabled={rebuilding}
              onPress={rebuild}
            />
          </View>
        </View>

        {/* Records */}
        <View className="mb-2 flex-row items-baseline justify-between">
          <Text className="ml-1 text-xs font-medium uppercase tracking-wider text-muted"><T k="auto.e51c55255b">{"Records"}</T></Text>
          <Text className="text-xs text-muted">
            {records.length} {records.length === 1 ? "entry" : "entries"}
          </Text>
        </View>

        {ordered.length === 0 ? (
          <View
            className="items-center rounded-2xl border border-border/50 bg-surface p-10"
            style={{ paddingVertical: 40, paddingHorizontal: 20 }}
          >
            <Text
              className="text-sm text-muted"
              style={{ textAlign: "center" }}
            ><T k="auto.085b3e1de6">{"No records yet. Signed entries will appear here as they arrive."}</T></Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {ordered.map((record) => (
              <Card key={record.txid} className="p-4">
                <View
                  className="flex-row items-start justify-between"
                  style={{ gap: 12 }}
                >
                  <View style={{ flex: 1 }}>
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                      <Text className="font-semibold text-text">
                        {record.type}
                      </Text>
                    </View>

                    <Text
                      className="mt-1 text-xs text-muted"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {shortHash(record.txid, 10, 8)}
                    </Text>
                    <Text
                      className="mt-0.5 text-xs text-muted"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      From {shortHash(record.from, 8, 6)}
                    </Text>

                    {record.rejectReason ? (
                      <View
                        className="mt-3 rounded-xl"
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          backgroundColor: "rgba(254,88,27,0.08)",
                          borderWidth: 1,
                          borderColor: "rgba(254,88,27,0.25)",
                        }}
                      >
                        <Text className="text-xs text-danger">
                          {record.rejectReason}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <ChainStatusBadge status={record.status} />
                </View>
              </Card>
            ))}
          </View>
        )}

        <Text
          className="mt-6 text-center text-xs text-muted"
          style={{ letterSpacing: 0.3 }}
        ><T k="auto.83dca89e36">{"Signed locally · verified against the chain on rebuild"}</T></Text>
      </ScrollView>
    </Screen>
  );
}
