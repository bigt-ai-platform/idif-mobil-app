import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { CopyRow } from "@/components/ui/CopyRow";
import { campaignService } from "@/services/campaignService";
import type { SettlementResult } from "@/services/settlementService";
import { useT } from "@/hooks/useT";

export interface PaymentModalProps {
  visible: boolean;
  txid: string;
  txRef: string;
  amount: number;
  currency: string;
  recipientAddress: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function PaymentModal({
  visible,
  txid,
  txRef,
  amount,
  currency,
  recipientAddress,
  onSuccess,
  onClose,
}: PaymentModalProps): React.JSX.Element {
  const { t } = useT();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0); // 0=ready, 1=transferring, 2=verifying, 3=confirmed
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSimulatePayment = async () => {
    setErrorMsg(null);
    setStep(1);

    // Step 1: Simulated wallet handoff
    await new Promise((r) => setTimeout(r, 600));
    setStep(2);

    // Step 2: Settlement verification on-chain
    const result: SettlementResult =
      await campaignService.verifyAndConfirmPledge(txid, {
        txRef,
        toAddress: recipientAddress,
        token: currency,
        amount,
        memo: `IDIF pledge ${txRef}`,
      });

    if (result.settled) {
      setStep(3);
      setTimeout(() => {
        onSuccess();
      }, 1000);
    } else {
      setStep(0);
      setErrorMsg(result.reason);
    }
  };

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

          <Text className="text-xl font-bold text-white mb-1">
            Peer-to-Peer Settlement
          </Text>
          <Text className="text-xs text-stone-400 mb-4">
            Transfer funds directly to creator address. IDIF never holds your
            assets.
          </Text>

          {/* QR Code and Destination */}
          <View className="items-center py-3 bg-stone-950 border border-stone-800 rounded-2xl mb-4">
            <View className="p-2 bg-white rounded-xl mb-3">
              <QRCode
                value={`${recipientAddress}?amount=${amount}&ref=${txRef}`}
                size={110}
              />
            </View>
            <Text className="text-lg font-bold text-primary/90 mb-1">
              {amount.toLocaleString()} {currency}
            </Text>
            <Text className="text-xs text-stone-400">
              Direct creator payment
            </Text>
          </View>

          <CopyRow
            label="Creator Address"
            value={recipientAddress}
            truncateLength={8}
          />
          <CopyRow
            label="Payment Memo / Ref"
            value={txRef}
            truncateLength={10}
          />

          {/* Error Message if failure */}
          {errorMsg && (
            <View className="mt-3 p-3 rounded-xl bg-red-950/40 border border-red-800/50">
              <Text className="text-xs text-red-400 font-semibold">
                {errorMsg}
              </Text>
            </View>
          )}

          {/* Stepper Status while in progress */}
          {step > 0 ? (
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
                  t("funding.stepConfirmed", "Confirmed on-chain!")}
              </Text>
            </View>
          ) : (
            <View className="mt-5 flex-row gap-3">
              <TouchableOpacity
                onPress={onClose}
                className="flex-1 bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[44px]"
              >
                <Text className="text-sm font-semibold text-stone-300">
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSimulatePayment}
                className="flex-1 bg-amber-500 rounded-xl py-3.5 items-center justify-center min-h-[44px]"
              >
                <Text className="text-sm font-bold text-stone-950">
                  {errorMsg
                    ? "Try again"
                    : t("funding.simulateWallet", "Simulate payment")}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
