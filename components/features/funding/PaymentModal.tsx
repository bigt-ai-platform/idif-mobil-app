import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { CopyRow } from "@/components/ui/CopyRow";
import { campaignService } from "@/services/campaignService";
import { isBackendLive } from "@/services/backend/config";
import { useT } from "@/hooks/useT";

export interface PaymentModalProps {
  visible: boolean;
  campaignId: string;
  amount: number;
  currency: string;
  recipientAddress: string;
  fromDid: string;
  anon: boolean;
  units?: number;
  /** Reconciliation reference shown to the payer (never used as a tx id). */
  memo: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function PaymentModal({
  visible,
  campaignId,
  amount,
  currency,
  recipientAddress,
  fromDid,
  anon,
  units,
  memo,
  onSuccess,
  onClose,
}: PaymentModalProps): React.JSX.Element {
  const { t } = useT();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [transactionId, setTransactionId] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{ pending: boolean; message: string } | null>(null);

  const live = isBackendLive;

  const handleVerify = async () => {
    // In mock mode the local simulator accepts the memo as its reference; in
    // live mode only the wallet's real transaction id can prove the transfer.
    const id = transactionId.trim() || (live ? "" : memo);
    if (!id) {
      setErrorMsg(
        t(
          "funding.txIdRequired",
          "Enter the transaction ID returned by your wallet after the transfer.",
        ),
      );
      return;
    }

    setErrorMsg(null);
    setOutcome(null);
    setStep(1);

    // Give the wallet a moment to broadcast before asking the chain relay.
    await new Promise((r) => setTimeout(r, 600));
    setStep(2);

    try {
      const result = await campaignService.submitPledgeAfterPayment(
        {
          campaignId,
          amount,
          currency,
          anon,
          units,
          transactionId: id,
          memo,
          recipientAddress,
        },
        fromDid,
      );

      if (result.status === "failed") {
        setStep(0);
        setErrorMsg(result.reason);
        return;
      }

      setOutcome({
        pending: result.status === "pending",
        message:
          result.status === "pending"
            ? result.reason
            : t(
                "funding.settlementConfirmed",
                "Transfer verified and pledge anchored to the ledger.",
              ),
      });
      setStep(3);
      setTimeout(() => {
        onSuccess();
      }, 1800);
    } catch (error) {
      setStep(0);
      setErrorMsg(
        error instanceof Error ? error.message : "Could not verify the transfer.",
      );
    }
  };

  const busy = step === 1 || step === 2;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/80">
        <View className="bg-stone-900 border-t border-stone-800 rounded-t-3xl p-5 pb-8">
          <View className="w-12 h-1 bg-stone-700 rounded-full self-center mb-4" />

          <Text className="text-xl font-bold text-white mb-1"><T k="auto.2894ab077d">{"Peer-to-Peer Settlement"}</T></Text>
          <Text className="text-xs text-stone-400 mb-4"><T k="auto.6de91b3bf9">{"Transfer funds directly to the creator address. IDIF never holds your assets."}</T></Text>

          {/* QR Code and Destination */}
          <View className="items-center py-3 bg-stone-950 border border-stone-800 rounded-2xl mb-4">
            <View className="p-2 bg-white rounded-xl mb-3">
              <QRCode
                value={`${recipientAddress}?amount=${amount}&ref=${memo}`}
                size={110}
              />
            </View>
            <Text className="text-lg font-bold text-primary/90 mb-1">
              {amount.toLocaleString()} {currency}
            </Text>
            <Text className="text-xs text-stone-400"><T k="auto.9317fe8ff8">{"Direct creator payment"}</T></Text>
          </View>

          <CopyRow
            label="Creator Address"
            value={recipientAddress}
            truncateLength={8}
          />
          <CopyRow
            label="Payment Memo / Ref"
            value={memo}
            truncateLength={10}
          />

          <View className="mt-3">
            <Text className="text-xs font-semibold text-stone-300 mb-1">
              {t("funding.txIdLabel", "Transaction ID")}
            </Text>
            <TextInput
              value={transactionId}
              onChangeText={setTransactionId}
              placeholder={live ? "0x… / transaction hash" : memo}
              placeholderTextColor="#78716C"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2.5 text-white text-xs"
              style={{ fontFamily: "monospace" }}
            />
            <Text className="text-[10px] text-stone-500 mt-1">
              {live
                ? t(
                    "funding.txIdHintLive",
                    "Paste the transaction ID from your wallet. It is verified on chain before the pledge is recorded.",
                  )
                : t(
                    "funding.txIdHintMock",
                    "Leave empty to use the local mock reference, or paste any reference for the mock flow.",
                  )}
            </Text>
          </View>

          {/* Error Message if failure */}
          {errorMsg && (
            <View className="mt-3 p-3 rounded-xl bg-red-950/40 border border-red-800/50">
              <Text className="text-xs text-red-400 font-semibold">
                {errorMsg}
              </Text>
            </View>
          )}

          {/* Stepper Status while in progress */}
          {busy || step === 3 ? (
            <View className="mt-5 p-4 rounded-xl bg-stone-950 border border-stone-800 items-center">
              <ActivityIndicator
                color="#E0A01B"
                size="small"
                className="mb-2"
              />
              <Text className="text-sm font-semibold text-primary/90">
                {step === 1 &&
                  t("funding.stepAwaiting", "Awaiting transfer...")}
                {step === 2 &&
                  t("funding.stepVerifying", "Verifying settlement...")}
                {step === 3 &&
                  (outcome?.pending
                    ? t(
                        "funding.stepPendingIndexer",
                        "Transfer confirmed — waiting for indexer reconciliation",
                      )
                    : t("funding.stepConfirmed", "Confirmed on-chain!"))}
              </Text>
              {step === 3 && outcome ? (
                <Text className="mt-2 text-[11px] text-stone-400 text-center">
                  {outcome.message}
                </Text>
              ) : null}
            </View>
          ) : (
            <View className="mt-5 flex-row gap-3">
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]"
              >
                <Text className="text-sm font-semibold text-stone-300"><T k="common.cancel">{"Cancel"}</T></Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleVerify}
                disabled={live && !transactionId.trim()}
                className={`flex-1 rounded-xl py-3.5 items-center justify-center min-h-[44px] ${
                  live && !transactionId.trim() ? "bg-amber-500/40" : "bg-amber-500"
                }`}
              >
                <Text className="text-sm font-bold text-stone-950">
                  {errorMsg
                    ? "Try again"
                    : live
                      ? t("funding.verifyTransfer", "Verify transfer")
                      : t("funding.simulateWallet", "Open wallet to pay")}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
