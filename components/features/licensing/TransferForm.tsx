import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator } from "react-native";
import { ShieldCheck, Check, AlertTriangle, Users } from "lucide-react-native";
import { PersonPickerSheet } from "./PersonPickerSheet";
import { TransferConfirmField } from "./TransferConfirmField";
import { TransferTimeline } from "./TransferTimeline";
import { PERSON_DIRECTORY, type PersonSearchResult } from "@/utils/search";
import { Avatar } from "@/components/ui/Avatar";
import { ChainStatusBadge } from "@/components/ui/ChainStatusBadge";
import { chainService } from "@/services/chainService";
import { isValidDidKey } from "@/services/backend/did";
import { isBackendLive } from "@/services/backend/config";
import { useToast } from "@/hooks/useToast";
import { useRouter } from "expo-router";

interface TransferFormProps {
  ipId: string;
  ipTitle: string;
  ipKind: string;
  currentDid: string;
}

export function TransferForm({
  ipId,
  ipTitle,
  ipKind,
  currentDid,
}: TransferFormProps) {
  const toast = useToast();
  const router = useRouter();

  const [selectedPerson, setSelectedPerson] = useState<
    PersonSearchResult | undefined
  >(
    isBackendLive
      ? undefined
      : PERSON_DIRECTORY.find((p) => p.did !== currentDid),
  );
  const [manualDid, setManualDid] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [pickerVisible, setPickerVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timelineStatus, setTimelineStatus] = useState<
    "requested" | "recorded" | "confirmed" | null
  >(null);

  const resolvedDid = manualDid.trim() || selectedPerson?.did || "";
  const recipientValid = isBackendLive
    ? isValidDidKey(resolvedDid)
    : /^did:/.test(resolvedDid);

  const canTransfer =
    Boolean(resolvedDid) &&
    recipientValid &&
    confirmText.trim() === "TRANSFER" &&
    !submitting &&
    !timelineStatus;

  async function handleTransfer() {
    if (!canTransfer || !resolvedDid) return;
    setSubmitting(true);
    setTimelineStatus("requested");

    try {
      setTimelineStatus("recorded");
      const result = await chainService.anchor(
        "ip-transfer",
        {
          ipId,
          newOwner: resolvedDid,
        },
        { to: ipId },
      );

      if (result.status === "confirmed") {
        setTimelineStatus("confirmed");
        toast.show("Ownership transfer confirmed on-chain", "success");
      } else {
        // The live backend accepts the record as pending; confirmation is a
        // separate trusted step. Do not claim finality before it happens.
        setTimelineStatus("recorded");
        toast.show(
          "Ownership transfer submitted; waiting for confirmation.",
          "info",
        );
      }
    } catch (err: any) {
      setTimelineStatus(null);
      toast.show(err?.message || "Transfer failed", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View className="gap-y-5">
      {/* Top summary of idea */}
      <View className="p-4 rounded-2xl bg-surface border border-border">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-10 h-10 rounded-xl bg-amber/10 items-center justify-center mr-3">
              <ShieldCheck size={20} color="#E0A01B" />
            </View>
            <View className="flex-1">
              <Text
                className="text-base font-semibold text-text"
                numberOfLines={1}
              >
                {ipTitle}
              </Text>
              <Text className="text-xs text-muted capitalize">
                {ipKind} · IP #{ipId.slice(0, 8)}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center bg-emerald-500/15 px-2 py-0.5 rounded-full">
            <Check size={11} color="#10B981" />
            <Text className="text-[10px] text-emerald-400 font-semibold ml-1"><T k="common.verified">{"Verified"}</T></Text>
          </View>
        </View>
      </View>

      {/* Warning Box */}
      <View className="p-4 rounded-2xl bg-amber/5 border-l-4 border-l-amber border border-border/40">
        <View className="flex-row items-start">
          <AlertTriangle size={18} color="#E0A01B" style={{ marginTop: 1 }} />
          <View className="ml-2.5 flex-1">
            <Text className="text-xs font-semibold text-primary uppercase tracking-wider mb-1"><T k="auto.150e114f34">{"Warning: Irreversible action"}</T></Text>
            <Text className="text-xs text-text leading-5"><T k="licensing.transferWarning">{"The new owner will control this idea, its licenses and its certificate. You will lose edit access. This can't be undone."}</T></Text>
          </View>
        </View>
      </View>

      {/* New owner picker */}
      <View>
        <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1.5"><T k="auto.2d5fff4c8a">{"New Owner"}</T></Text>
        <Pressable
          onPress={() => setPickerVisible(true)}
          disabled={Boolean(timelineStatus)}
          className="p-3.5 rounded-xl bg-surface border border-border flex-row items-center justify-between active:bg-surface/70"
        >
          {selectedPerson ? (
            <View className="flex-row items-center flex-1 mr-2">
              <Avatar name={selectedPerson.name} size="sm" />
              <View className="ml-2.5 flex-1">
                <Text className="text-sm font-semibold text-text">
                  {selectedPerson.name}
                </Text>
                <Text className="text-xs text-muted">
                  {selectedPerson.handle}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center">
              <Users size={18} color="#A39B8F" />
              <Text className="text-sm text-muted ml-2"><T k="auto.0b7cd20de5">{"Choose new owner"}</T></Text>
            </View>
          )}
          {!timelineStatus && (
            <Text className="text-xs font-semibold text-primary"><T k="auto.64fbd995d3">{"Change"}</T></Text>
          )}
        </Pressable>
        <TextInput
          value={manualDid}
          onChangeText={setManualDid}
          placeholder="…or paste a did:key new owner"
          placeholderTextColor="#A39B8F"
          autoCapitalize="none"
          autoCorrect={false}
          testID="transfer-did-input"
          accessibilityLabel="New owner DID"
          className="p-3 rounded-xl bg-surface border border-border text-xs text-text font-mono mt-2"
        />
        {isBackendLive && manualDid.trim() && !isValidDidKey(manualDid.trim()) ? (
          <Text className="text-xs text-rose-400 mt-1"><T k="auto.7164fec538">{"Enter a valid Ed25519 did:key."}</T></Text>
        ) : null}
      </View>

      {/* Timeline if initiated */}
      {timelineStatus ? (
        <View className="p-4 rounded-2xl bg-surface border border-border">
          <TransferTimeline status={timelineStatus} />
          {timelineStatus === "confirmed" ? (
            <Pressable
              onPress={() => router.back()}
              className="mt-4 w-full py-3 rounded-xl bg-surface border border-border/80 items-center justify-center active:bg-surface/50"
            >
              <Text className="text-xs font-semibold text-text"><T k="auto.c518ecd2ee">{"Return to project"}</T></Text>
            </Pressable>
          ) : (
            <View className="mt-2 items-center">
              <Text className="text-xs text-muted"><T k="auto.0c573cd981">{"Transferring ownership. Record is pending ledger consensus..."}</T></Text>
            </View>
          )}
        </View>
      ) : (
        <>
          {/* Typed confirmation field */}
          <TransferConfirmField
            value={confirmText}
            onChangeText={setConfirmText}
            expectedWord="TRANSFER"
          />

          {/* Red outline destructive button */}
          <Pressable
            onPress={handleTransfer}
            disabled={!canTransfer}
            className={`w-full py-3.5 rounded-xl border border-red-500/80 items-center justify-center mt-2 ${
              canTransfer ? "bg-red-500/10 active:bg-red-500/20" : "opacity-30"
            }`}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Text className="text-sm font-semibold text-red-400"><T k="licensing.transferRights">{"Transfer rights"}</T></Text>
            )}
          </Pressable>
        </>
      )}

      <PersonPickerSheet
        visible={pickerVisible}
        selectedDid={selectedPerson?.did}
        excludeDid={currentDid}
        title="Select New Owner"
        onSelect={setSelectedPerson}
        onClose={() => setPickerVisible(false)}
      />
    </View>
  );
}
