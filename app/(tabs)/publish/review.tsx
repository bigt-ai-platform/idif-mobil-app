import React, { useEffect } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { usePublishStore } from "@/store/publishStore";
import { ReviewSummary } from "@/components/features/publish/ReviewSummary";
import { FingerprintField } from "@/components/features/publish/FingerprintField";
import { FeeEstimate } from "@/components/features/publish/FeeEstimate";
import { AgreementCheckbox } from "@/components/features/publish/AgreementCheckbox";
import { PublishStepHeader } from "@/components/features/publish/PublishStepHeader";
import { PublishFooter } from "@/components/features/publish/PublishFooter";
import { Screen } from "@/components/ui";
import { useToast } from "@/hooks";
import { computeFingerprint, estimateFee } from "@/services/publishService";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import * as Clipboard from "expo-clipboard";
import { ShieldCheck } from "lucide-react-native";
import { chainService } from "@/services/chainService";
import { useAuthStore } from "@/store/authStore";

export default function PublishReviewScreen() {
  const { draft, updateDraft } = usePublishStore();
  const toast = useToast();
  const walletLocked = useAuthStore((state) => state.walletLocked);
  const sheetRef = React.useRef<BottomSheetModal>(null);

  useEffect(() => {
    if (!draft.title.trim() || !draft.description.trim() || !draft.protection) {
      toast.show(
        "Complete the earlier steps before reviewing and publishing.",
        "info",
      );
      router.replace("/(tabs)/publish/details");
    }
  }, [draft, toast]);

  const fingerprint = computeFingerprint(draft);
  const fee = estimateFee(draft.protection, draft.files.length);
  useEffect(() => {
    updateDraft({ fingerprint, feeTokens: fee.tokens, feeUsd: fee.usd });
  }, [fingerprint, fee.tokens, fee.usd, updateDraft]);

  async function handleCopy() {
    await Clipboard.setStringAsync(fingerprint);
    toast.show("Copied", "info");
  }

  function onEdit(step: "details" | "protection" | "files") {
    if (step === "details") router.push("/(tabs)/publish/details");
    if (step === "protection") router.push("/(tabs)/publish/protection");
    if (step === "files") router.push("/(tabs)/publish");
  }

  return (
    <Screen padded={false} className="bg-background">
      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        <PublishStepHeader
          title="Protect Idea Step 4 Ledger Review"
          stepIndex={3}
          onBack={() => router.back()}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 140 }}
        >
          <View style={{ flexDirection: "column", gap: 4, marginBottom: 16 }}>
            <Text
              style={{
                color: "#E9E1D8",
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 28,
                lineHeight: 34,
              }}
            >
              Review & Confirm Notarization
            </Text>
            <Text
              style={{
                color: "#D5C4AE",
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                lineHeight: 20,
              }}
            >
              Verify your idea metadata and cryptographic digest before
              permanent blockchain anchoring.
            </Text>
          </View>

          <ReviewSummary draft={draft} onEdit={onEdit} />
          <FingerprintField
            value={draft.fingerprint || fingerprint}
            onCopy={handleCopy}
          />
          <FeeEstimate
            tokens={draft.feeTokens || fee.tokens}
            usd={draft.feeUsd || fee.usd}
          />

          <AgreementCheckbox
            checked={draft.agreement}
            onToggle={() => updateDraft({ agreement: !draft.agreement })}
            error={draft.agreement ? undefined : "Required to continue."}
          />
        </ScrollView>
      </View>

      <PublishFooter
        label={`Publish to Blockchain (${draft.feeTokens || fee.tokens} ETH) →`}
        secondaryLabel="Save Draft & Exit"
        onSecondaryPress={() => router.back()}
        disabled={!draft.agreement}
        onPress={() => {
          if (!draft.agreement) {
            toast.show(
              "Please confirm the ownership statement before publishing.",
              "info",
            );
            return;
          }
          sheetRef.current?.present();
        }}
      />

      <ConfirmSheet
        ref={sheetRef}
        title="Publish to blockchain"
        description="Unlock your wallet with Smart ID or PIN before signing this record."
        summary={`Publish “${draft.title}” as ${draft.protection?.replace("-", " ") || "timestamp only"} for ${draft.feeTokens || fee.tokens} tokens. This can't be undone.`}
        confirmLabel="Continue to wallet unlock"
        cancelLabel="Keep editing"
        onConfirm={async () => {
          sheetRef.current?.dismiss();
          if (walletLocked) {
            router.push("/wallet-locked?returnTo=publish");
            return;
          }
          try {
            // Build a unique 32-char hex ID:
            // use the fingerprint hex as a prefix, then fill the rest with
            // timestamp + random bytes so every publish has a distinct ID.
            const fpHex = fingerprint.replace(/[^0-9a-f]/gi, "").toLowerCase().slice(0, 16);
            const tsHex = Date.now().toString(16).padStart(12, "0").slice(-12);
            const rndHex = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
            const ipId = (fpHex + tsHex + rndHex).slice(0, 32).padEnd(32, "0");
            const result = await chainService.anchor(
              "ip-register",
              {
                ipId,
                title: draft.title,
                abstractCid: `cid:${ipId}-abstract`,
                docCid: `cid:${ipId}-documents`,
                docHash: draft.fingerprint || fingerprint,
                kind:
                  draft.protection === "tradesecret"
                    ? "tradesecret"
                    : (draft.protection ?? "copyright"),
                authors: [
                  useAuthStore.getState().activeDid,
                  ...draft.coAuthors,
                ],
                license: draft.license,
                jurisdictions: draft.jurisdictions,
                timestampOnly: draft.timestampOnly,
                version: 1,
              },
              { from: useAuthStore.getState().activeDid, to: ipId },
            );
            await chainService.anchor(
              "project",
              {
                groupId: "a".repeat(64),
                ipId,
                title: draft.title,
                stage: "idea",
                visibility: draft.visibility,
                summaryCid: `cid:${ipId}-summary`,
              },
              {
                from: useAuthStore.getState().activeDid,
                to: `project-${ipId}`,
              },
            );
            router.replace({
              pathname: "/(tabs)/publish/success",
              params: { txid: result.txid, fingerprint },
            });
          } catch (error) {
            if (error instanceof Error && error.message === "WALLET_LOCKED")
              router.push("/wallet-locked?returnTo=publish");
            else
              toast.show(
                error instanceof Error
                  ? error.message
                  : "Unable to create the record.",
                "error",
              );
          }
        }}
        onCancel={() => {}}
      />
    </Screen>
  );
}
