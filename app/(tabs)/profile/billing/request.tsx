import { T } from '@/components/ui/T';
﻿import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "../../../../components/ui/Header";
import { chainService } from "../../../../services/chainService";
import { useT } from "@/hooks/useT";
import { useAuthStore } from "../../../../store/authStore";

export default function CreatePaymentRequestScreen() {
  const { t } = useT();
  const router = useRouter();
  const activeDid = useAuthStore((s) => s.activeDid) || "did:idif:local-user";

  const [toDid, setToDid] = useState("");
  const [amount, setAmount] = useState("");
  const [token, setToken] = useState<"BIG" | "USD">("BIG");
  const [memo, setMemo] = useState("");
  const [dueDays, setDueDays] = useState<number>(7);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    const parsedAmount = parseFloat(amount);
    if (!toDid.trim()) {
      Alert.alert(
        t("common.error", "Error"),
        t("billing.recipientRequired", "Please enter a recipient DID."),
      );
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert(
        t("common.error", "Error"),
        t("billing.invalidAmount", "Please enter a valid amount."),
      );
      return;
    }

    setLoading(true);
    try {
      const requestId = `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const dueDate = new Date(
        Date.now() + dueDays * 24 * 60 * 60 * 1000,
      ).toISOString();

      await chainService.anchor(
        "payment-request",
        {
          requestId,
          to: toDid.trim(),
          amount: parsedAmount,
          token,
          memo: memo.trim(),
          due: dueDate,
          status: "open",
        },
        { to: toDid.trim() },
      );

      Alert.alert(
        t("billing.requestCreatedTitle", "Request Created"),
        t(
          "billing.requestCreatedMsg",
          "Your payment request has been signed and anchored.",
        ),
        [{ text: t("common.done", "Done"), onPress: () => router.back() }],
      );
    } catch (err: any) {
      Alert.alert(
        t("common.error", "Error"),
        err?.message || "Failed to create payment request",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header
        title={t("billing.createRequestTitle", "New Payment Request")}
        showBack
      />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-4">
          <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1.5">
            {t("billing.recipientDid", "Recipient DID")} *
          </Text>
          <TextInput
            value={toDid}
            onChangeText={setToDid}
            placeholder="did:idif:user-..."
            placeholderTextColor="#7A7265"
            className="w-full bg-[#25211B] border border-[#35302A] rounded-xl px-3 py-3 text-white text-xs font-mono"
            autoCapitalize="none"
          />
        </View>

        <View className="flex-row gap-3 mb-4">
          <View className="flex-1">
            <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1.5">
              {t("billing.amount", "Amount")} *
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#7A7265"
              keyboardType="numeric"
              className="w-full bg-[#25211B] border border-[#35302A] rounded-xl px-3 py-3 text-white text-base font-bold"
            />
          </View>

          <View className="w-28">
            <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1.5">
              {t("billing.token", "Token")}
            </Text>
            <View className="flex-row bg-[#25211B] border border-[#35302A] rounded-xl p-1">
              <TouchableOpacity
                onPress={() => setToken("BIG")}
                className={`flex-1 py-2 rounded-lg items-center ${token === "BIG" ? "bg-amber-500" : ""}`}
              >
                <Text
                  className={`text-xs font-bold ${token === "BIG" ? "text-[#14110C]" : "text-[#A39B8F]"}`}
                ><T k="auto.dc01deceac">{"BIG"}</T></Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setToken("USD")}
                className={`flex-1 py-2 rounded-lg items-center ${token === "USD" ? "bg-amber-500" : ""}`}
              >
                <Text
                  className={`text-xs font-bold ${token === "USD" ? "text-[#14110C]" : "text-[#A39B8F]"}`}
                ><T k="auto.57814cfbae">{"USD"}</T></Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View className="mb-4">
          <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1.5">
            {t("billing.memo", "Memo / Reason")}
          </Text>
          <TextInput
            value={memo}
            onChangeText={setMemo}
            placeholder={t(
              "billing.memoPlaceholder",
              "e.g. Design review payment",
            )}
            placeholderTextColor="#7A7265"
            className="w-full bg-[#25211B] border border-[#35302A] rounded-xl px-3 py-3 text-white text-xs"
          />
        </View>

        <View className="mb-6">
          <Text className="text-[#A39B8F] text-xs font-semibold uppercase mb-1.5">
            {t("billing.dueIn", "Payment Due In")}
          </Text>
          <View className="flex-row gap-2">
            {[3, 7, 14, 30].map((days) => (
              <TouchableOpacity
                key={days}
                onPress={() => setDueDays(days)}
                className={`flex-1 py-2.5 rounded-xl border items-center ${
                  dueDays === days
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-[#25211B] border-[#35302A]"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    dueDays === days ? "text-primary/90" : "text-[#A39B8F]"
                  }`}
                >
                  {days}d
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          onPress={handleCreate}
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center flex-row gap-2"
        >
          {loading ? (
            <ActivityIndicator color="#14110C" size="small" />
          ) : (
            <Text className="text-[#14110C] font-bold text-sm">
              {t("billing.submitRequest", "Sign & Send Request")}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
