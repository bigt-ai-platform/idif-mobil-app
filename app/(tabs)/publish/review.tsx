import { T } from '@/components/ui/T';
import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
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
import {
  computeContentFingerprint,
  estimateFee,
  uploadPublishDocuments,
} from "@/services/publishService";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import * as Clipboard from "expo-clipboard";
import { chainService } from "@/services/chainService";
import { useAuthStore } from "@/store/authStore";

export default function PublishReviewScreen() {
  const { draft, updateDraft, resetDraft } = usePublishStore();
  const toast = useToast();
  const activeDid = useAuthStore((state) => state.activeDid);
  const walletLocked = useAuthStore((state) => state.walletLocked);
  const sheetRef = React.useRef<BottomSheetModal>(null);
  const publishedRef = React.useRef(false);

  const [hashState, setHashState] = useState<{
    key: string;
    hash?: string;
    error?: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filesKey = draft.files.map((file) => `${file.id}:${file.status}`).join("|");
  const liveHash = hashState?.key === filesKey ? hashState.hash ?? null : null;
  // A completed IP registration only applies to the exact files and title it
  // committed to. Reusing it after an edit would publish the wrong proof.
  const registrationValid = Boolean(
    draft.ipRegistration &&
      draft.ipRegistration.title === draft.title &&
      draft.ipRegistration.filesKey === filesKey,
  );
  const contentHash = liveHash ?? (registrationValid ? draft.ipRegistration?.docHash ?? null : null);
  // Unreadable files only block a *new* registration; a valid completed one can
  // be resumed without the picker cache.
  const hashError =
    !registrationValid && hashState?.key === filesKey
      ? hashState.error ?? null
      : null;
  // No digest result for the current file set yet (the effect is still reading
  // or hashing).
  const hasPublishableFiles = draft.files.some((file) => file.status === "done");
  const hashPending =
    hasPublishableFiles && !liveHash && hashState?.key !== filesKey;

  useEffect(() => {
    if (publishedRef.current) return;
    if (!draft.title.trim() || !draft.description.trim() || !draft.protection) {
      toast.show(
        "Complete the earlier steps before reviewing and publishing.",
        "info",
      );
      router.replace("/(tabs)/publish/details");
      return;
    }
    // A valid completed registration can be resumed even if the picker cache
    // was cleared; otherwise the review needs at least one finished file.
    if (!registrationValid && !hasPublishableFiles) {
      toast.show(
        "Add a complete file before reviewing and publishing.",
        "info",
      );
      router.replace("/(tabs)/publish");
    }
  }, [draft, hasPublishableFiles, registrationValid, toast]);

  // The fingerprint commits to the selected bytes, so it is computed from the
  // files themselves rather than from file names or local picker URIs.
  useEffect(() => {
    let cancelled = false;
    if (!draft.files.some((file) => file.status === "done")) return;

    computeContentFingerprint(draft.files)
      .then((hash) => {
        if (cancelled) return;
        setHashState({ key: filesKey, hash });
        updateDraft({ fingerprint: hash });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setHashState({
          key: filesKey,
          error:
            error instanceof Error
              ? error.message
              : "Could not hash the selected files.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [draft.files, filesKey, updateDraft]);

  const fee = estimateFee(draft.protection, draft.files.length);

  useEffect(() => {
    if (draft.feeTokens === fee.tokens && draft.feeUsd === fee.usd) return;
    updateDraft({ feeTokens: fee.tokens, feeUsd: fee.usd });
  }, [draft.feeTokens, draft.feeUsd, fee.tokens, fee.usd, updateDraft]);

  async function handleCopy() {
    if (!contentHash) return;
    await Clipboard.setStringAsync(contentHash);
    toast.show("Copied", "info");
  }

  function onEdit(step: "details" | "protection" | "files") {
    if (step === "details") router.push("/(tabs)/publish/details");
    if (step === "protection") router.push("/(tabs)/publish/protection");
    if (step === "files") router.push("/(tabs)/publish");
  }

  async function publish() {
    if (!contentHash || submitting) return;
    setSubmitting(true);
    try {
      // Registration is the step that can succeed and still leave the local
      // flow incomplete. Resume from the persisted result on retry so we never
      // anchor two `social.ip-register` records for one proof.
      let registration = registrationValid ? draft.ipRegistration : undefined;
      if (!registration) {
        // Re-hash (and upload in live mode) before anchoring. The expected hash
        // guards against a file that was replaced after the review rendered.
        const documents = await uploadPublishDocuments(draft.files, contentHash);
        const registered = await chainService.registerIpAsset({
          title: draft.title,
          kind:
            draft.protection === "tradesecret"
              ? "tradesecret"
              : (draft.protection ?? "copyright"),
          authors: [activeDid, ...draft.coAuthors],
          license: draft.license,
          jurisdictions: draft.jurisdictions,
          docCid: documents.docCid,
          docHash: documents.docHash,
          abstract: draft.description,
          mockIpId: contentHash.slice(0, 32),
        });
        registration = {
          ipId: registered.ipId,
          txid: registered.txid,
          docCid: documents.docCid,
          docHash: documents.docHash,
          title: draft.title,
          filesKey,
        };
        updateDraft({ ipRegistration: registration });
      }

      const project = await chainService.anchor(
        "project",
        {
          groupId: contentHash,
          ipId: registration.ipId,
          title: draft.title,
          stage: "idea",
          visibility: draft.visibility,
          summary: draft.description,
          validated: false,
        },
        { from: activeDid, to: registration.ipId },
      );
      if (project.status === "rejected") {
        throw new Error("The ledger rejected this project record.");
      }
      publishedRef.current = true;
      resetDraft();
      // Defer the route change until the confirmation sheet has finished
      // dismissing; navigating inside the sheet callback is lost on web.
      setTimeout(() => {
        router.replace(
          `/publish/success?txid=${encodeURIComponent(project.txid)}&fingerprint=${encodeURIComponent(contentHash)}&ipId=${encodeURIComponent(registration.ipId)}&ipTxid=${encodeURIComponent(registration.txid)}` as never,
        );
      }, 0);
    } catch (error) {
      if (error instanceof Error && error.message === "WALLET_LOCKED") {
        router.push("/wallet-locked?returnTo=publish");
      } else {
        toast.show(
          error instanceof Error ? error.message : "Unable to create the record.",
          "error",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  const cannotPublish = !draft.agreement || !contentHash || hashPending || Boolean(hashError) || submitting;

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
            ><T k="auto.3690ab572f">{"Review & Confirm Notarization"}</T></Text>
            <Text
              style={{
                color: "#D5C4AE",
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                lineHeight: 20,
              }}
            ><T k="auto.32cf3d1930">{"Verify your idea metadata and cryptographic digest before permanent blockchain anchoring."}</T></Text>
          </View>

          <ReviewSummary draft={draft} onEdit={onEdit} />

          {hashError ? (
            <View
              className="mb-4 p-3 rounded-xl border border-red-800/60 bg-red-950/30"
              accessibilityRole="alert"
            >
              <Text className="text-xs font-semibold text-red-400">{hashError}</Text>
            </View>
          ) : contentHash ? (
            <FingerprintField
              value={contentHash}
              onCopy={handleCopy}
            />
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                marginBottom: 16,
                padding: 16,
                borderRadius: 12,
                backgroundColor: "#1E1B16",
              }}
            >
              <ActivityIndicator size="small" color="#FFBB39" />
              <Text style={{ color: "#D5C4AE", fontSize: 12 }}><T k="auto.8bd1c0b3d8">{"Hashing selected files…"}</T></Text>
            </View>
          )}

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
        label={
          submitting
            ? "Publishing…"
            : `Publish to Ledger (${draft.feeTokens || fee.tokens} tokens) →`
        }
        secondaryLabel="Save Draft & Exit"
        onSecondaryPress={() => router.back()}
        disabled={cannotPublish}
        onPress={() => {
          if (!draft.agreement) {
            toast.show(
              "Please confirm the ownership statement before publishing.",
              "info",
            );
            return;
          }
          if (!contentHash) {
            toast.show("Wait for the file digest before publishing.", "info");
            return;
          }
          sheetRef.current?.present();
        }}
      />

      <ConfirmSheet
        ref={sheetRef}
        title="Publish to blockchain"
        description="Unlock your wallet key with your device credential before signing this record."
        summary={`Publish “${draft.title}” as ${draft.protection?.replace("-", " ") || "timestamp only"} for ${draft.feeTokens || fee.tokens} tokens. This can't be undone.`}
        confirmLabel="Continue to wallet unlock"
        cancelLabel="Keep editing"
        onConfirm={async () => {
          sheetRef.current?.dismiss();
          if (walletLocked) {
            router.push("/wallet-locked?returnTo=publish");
            return;
          }
          await publish();
        }}
        onCancel={() => {}}
      />
    </Screen>
  );
}
