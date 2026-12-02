import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Share,
  ActivityIndicator,
} from "react-native";
import { chainService } from "@/services/chainService";
import { buildPaymentRequestJson } from "@/lib/paymentRequest";
import { useAuthStore } from "@/store/authStore";
import { useToast } from "@/hooks/useToast";
import { QRCard } from "@/components/ui/QRCard";
import { X, Copy, Share2 } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";

interface RequestPaymentSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function defaultDueDate(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function RequestPaymentSheet({
  visible,
  onClose,
  onSuccess,
}: RequestPaymentSheetProps) {
  const activeDid = useAuthStore((s) => s.activeDid);
  const toast = useToast();

  const [amountStr, setAmountStr] = useState("");
  const [token, setToken] = useState("BIG");
  const [memo, setMemo] = useState("");
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [submitting, setSubmitting] = useState(false);
  const [createdRequest, setCreatedRequest] = useState<{
    requestId: string;
    qrPayload: string;
    amount: number;
    token: string;
    memo: string;
  } | null>(null);

  const amountNum = parseFloat(amountStr) || 0;
  const isValid = amountNum > 0 && memo.trim().length > 0;

  async function handleCreateRequest() {
    if (!isValid || submitting) return;
    setSubmitting(true);
    try {
      const requestId = `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await chainService.anchor(
        "payment-request",
        {
          requestId,
          to: activeDid,
          amount: amountNum,
          token,
          memo: memo.trim(),
          due: dueDate,
          status: "open",
        },
        { to: requestId },
      );

      const qrPayload = buildPaymentRequestJson({
        address: activeDid ?? "",
        amount: amountNum,
        token,
        memo: memo.trim(),
      });
      setCreatedRequest({
        requestId,
        qrPayload,
        amount: amountNum,
        token,
        memo: memo.trim(),
      });
      toast.show("Payment request anchored to ledger", "success");
      onSuccess?.();
    } catch (err: any) {
      toast.show(err?.message || "Failed to create payment request", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy(text: string, label: string) {
    await Clipboard.setStringAsync(text);
    toast.show(`${label} copied`, "success");
  }

  async function handleShare() {
    if (!createdRequest) return;
    try {
      await Share.share({
        message: `IDIF Payment Request: ${createdRequest.amount} ${createdRequest.token} for "${createdRequest.memo}". Pay to ${activeDid}`,
      });
    } catch {
      // ignore
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/70">
        <View className="bg-surface rounded-t-3xl border-t border-border p-5 max-h-[90%]">
          <View className="flex-row items-center justify-between pb-3 border-b border-border/40">
            <Text className="text-base font-semibold text-text">
              {createdRequest ? "Payment Request Created" : "Request Payment"}
            </Text>
            <Pressable
              onPress={() => {
                setCreatedRequest(null);
                onClose();
              }}
              hitSlop={8}
            >
              <X size={20} color="#A39B8F" />
            </Pressable>
          </View>

          {createdRequest ? (
            <View className="py-4 items-center gap-y-3">
              <QRCard
                title={`${createdRequest.amount} ${createdRequest.token}`}
                value={createdRequest.qrPayload}
                subtitle={createdRequest.memo}
                note="Scan with compatible wallet to fulfill payment request"
              />

              <View className="w-full bg-background/50 border border-border/40 rounded-xl p-3 gap-y-2 mt-2">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs text-muted"><T k="auto.309f24b4f6">{"Recipient Address"}</T></Text>
                  <Pressable
                    onPress={() => handleCopy(activeDid, "Address")}
                    className="flex-row items-center"
                    hitSlop={6}
                  >
                    <Text className="text-xs font-mono text-primary mr-1">
                      {activeDid.slice(0, 16)}...
                    </Text>
                    <Copy size={12} color="#E0A01B" />
                  </Pressable>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-xs text-muted"><T k="billing.amount">{"Amount"}</T></Text>
                  <Pressable
                    onPress={() =>
                      handleCopy(
                        `${createdRequest.amount} ${createdRequest.token}`,
                        "Amount",
                      )
                    }
                    className="flex-row items-center"
                    hitSlop={6}
                  >
                    <Text className="text-xs text-text font-semibold mr-1">
                      {createdRequest.amount} {createdRequest.token}
                    </Text>
                    <Copy size={12} color="#A39B8F" />
                  </Pressable>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text className="text-xs text-muted"><T k="auto.1fd79b9555">{"Memo"}</T></Text>
                  <Pressable
                    onPress={() => handleCopy(createdRequest.memo, "Memo")}
                    className="flex-row items-center"
                    hitSlop={6}
                  >
                    <Text className="text-xs text-text mr-1">
                      {createdRequest.memo}
                    </Text>
                    <Copy size={12} color="#A39B8F" />
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={handleShare}
                className="w-full py-3 rounded-xl bg-amber-400 active:bg-amber-600 flex-row items-center justify-center mt-2"
              >
                <Share2 size={16} color="#14110C" />
                <Text className="text-xs font-semibold text-background ml-1.5"><T k="auto.aab206f712">{"Share Request"}</T></Text>
              </Pressable>
            </View>
          ) : (
            <View className="py-4 gap-y-3.5">
              <View>
                <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1"><T k="billing.amount">{"Amount"}</T></Text>
                <TextInput
                  value={amountStr}
                  onChangeText={setAmountStr}
                  keyboardType="numeric"
                  placeholder="100"
                  placeholderTextColor="#A39B8F"
                  className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
                />
              </View>

              <View>
                <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1"><T k="billing.token">{"Token"}</T></Text>
                <TextInput
                  value={token}
                  onChangeText={setToken}
                  placeholder="BIG"
                  placeholderTextColor="#A39B8F"
                  className="p-3 rounded-xl bg-surface border border-border text-sm text-text uppercase"
                />
              </View>

              <View>
                <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1"><T k="auto.1fd79b9555">{"Memo"}</T></Text>
                <TextInput
                  value={memo}
                  onChangeText={setMemo}
                  placeholder="Reason for payment request"
                  placeholderTextColor="#A39B8F"
                  className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
                />
              </View>

              <View>
                <Text className="text-xs uppercase tracking-wider text-muted font-medium mb-1"><T k="auto.a1b308ec70">{"Due Date"}</T></Text>
                <TextInput
                  value={dueDate}
                  onChangeText={setDueDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A39B8F"
                  className="p-3 rounded-xl bg-surface border border-border text-sm text-text"
                />
              </View>

              <Pressable
                onPress={handleCreateRequest}
                disabled={!isValid || submitting}
                className={`w-full py-3.5 rounded-xl mt-3 items-center justify-center ${
                  isValid && !submitting
                    ? "bg-amber-400 active:bg-amber-600"
                    : "bg-surface border border-border/60 opacity-40"
                }`}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#14110C" />
                ) : (
                  <Text
                    className={`text-sm font-semibold ${
                      isValid ? "text-background" : "text-muted"
                    }`}
                  ><T k="auto.336f964658">{"Create request"}</T></Text>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
