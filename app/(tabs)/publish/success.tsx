import { T } from '@/components/ui/T';
import React from "react";
import { Pressable, Text, View, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { Screen, Button, ChainStatusBadge } from "@/components/ui";
import { useRecordStatus } from "@/hooks/useRecordStatus";
import { useSubmissionStatus } from "@/hooks/useSubmissionStatus";
import { useToast } from "@/hooks";

const colors = {
  background: "#16130E",
  surface: "#2D2924",
  text: "#E9E1D8",
  outline: "#9D8F7A",
  muted: "#D5C4AE",
  primary: "#FFBB39",
  success: "#61DE97",
};

function shortTxid(txid?: string) {
  if (!txid) return "—";
  if (txid.length <= 20) return txid;
  return `${txid.slice(0, 10)}…${txid.slice(-8)}`;
}

export default function PublishSuccessScreen() {
  const { txid, ipId, ipTxid } = useLocalSearchParams<{
    txid?: string;
    ipId?: string;
    ipTxid?: string;
  }>();
  const router = useRouter();
  const toast = useToast();
  const record = useRecordStatus(txid ?? null);
  const { submission, setSubmission } = useSubmissionStatus();

  React.useEffect(() => {
    if (txid) setSubmission({ txid, status: "pending" });
  }, [txid, setSubmission]);

  const status = submission?.status ?? record?.status ?? null;

  async function copyTxid() {
    if (!txid) return;
    await Clipboard.setStringAsync(txid);
    toast.show("Transaction ID copied.", "success");
  }

  return (
    <Screen padded={false} className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: 24,
          paddingVertical: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Success mark */}
        <View style={{ alignItems: "center" }}>
          <View
            className="items-center justify-center"
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "rgba(97,222,151,0.10)",
              borderWidth: 1,
              borderColor: "rgba(97,222,151,0.30)",
            }}
          >
            <Check size={28} color={colors.success} strokeWidth={2.4} />
          </View>
        </View>

        {/* Title + copy */}
        <Text
          className="font-display text-2xl font-semibold text-text"
          style={{ marginTop: 20, textAlign: "center" }}
        ><T k="auto.5243a26c71">{"Record submitted"}</T></Text>
        <Text
          className="text-muted"
          style={{ marginTop: 8, textAlign: "center", lineHeight: 20 }}
        ><T k="auto.807bb7fa90">{"Your record was accepted. It stays pending until the backend or chain confirmer confirms it; this screen updates automatically."}</T></Text>

        {/* Status card */}
        <View
          className="rounded-2xl border border-border/50 bg-surface"
          style={{ marginTop: 28, padding: 16 }}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-xs uppercase tracking-wider text-muted"><T k="auto.bae7d5be70">{"Status"}</T></Text>
            {status ? (
              <ChainStatusBadge status={status} />
            ) : (
              <Text className="text-xs text-muted"><T k="auto.3650b57a63">{"Waiting…"}</T></Text>
            )}
          </View>

          <View
            style={{
              height: 1,
              backgroundColor: "rgba(157,143,122,0.20)",
              marginVertical: 12,
            }}
          />

          <View className="flex-row items-center justify-between">
            <Text className="text-xs uppercase tracking-wider text-muted"><T k="auto.1a7b7c1b33">{"Transaction"}</T></Text>
            <Pressable
              onPress={copyTxid}
              hitSlop={8}
              disabled={!txid}
              accessibilityRole="button"
              accessibilityLabel="Copy transaction ID"
            >
              <Text
                className="text-xs text-text"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {shortTxid(txid)}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Actions */}
        <View style={{ marginTop: 28 }}>
          <Button
            label="Back to dashboard"
            onPress={() => router.replace("/(tabs)")}
          />
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/certificate",
                params: {
                  ...(ipId ? { ipId } : {}),
                  ...(ipTxid ? { txid: ipTxid } : {}),
                },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="View proof certificate"
            hitSlop={10}
            style={{
              marginTop: 16,
              alignItems: "center",
              justifyContent: "center",
              paddingVertical: 12,
            }}
          >
            <Text
              className="text-sm font-medium text-muted"
              style={{ textDecorationLine: "underline" }}
            ><T k="auto.14923cd317">{"View proof certificate"}</T></Text>
          </Pressable>
        </View>

        <Text
          className="text-muted"
          style={{
            marginTop: 24,
            textAlign: "center",
            fontSize: 11,
            letterSpacing: 0.3,
          }}
        ><T k="auto.5473323373">{"You can verify this record any time from the ledger."}</T></Text>
      </ScrollView>
    </Screen>
  );
}
