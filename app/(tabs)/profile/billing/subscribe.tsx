import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Header } from "../../../../components/ui/Header";
import {
  SubscribeSummary,
  SubscribeResult,
} from "../../../../components/features/billing";
import {
  PLANS,
  PLATFORM_ADDRESS,
  SUBSCRIPTION_MEMO_PREFIX,
  USD_PER_BIG,
  PLAN_PURCHASE_MODE,
} from "../../../../constants/config";
import { useAuthStore } from "../../../../store/authStore";
import { nextPeriodEnd } from "../../../../utils/entitlements";
import { useSubmissionStatus } from '@/hooks/useSubmissionStatus';
import { walletService } from "../../../../services/walletService";
import { chainService } from "../../../../services/chainService";
import { settlementService } from "../../../../services/settlementService";
import { verifyPlanPayment } from "../../../../services/backend/api";
import { isBackendLive } from "../../../../services/backend/config";
import { shortenHash } from "../../../../utils/format";
import { useT } from "@/hooks/useT";
import { Icon } from "../../../../components/ui/Icon";
import { ExternalLink, ShieldCheck } from "lucide-react-native";

export default function SubscribeScreen() {
  const { t } = useT();
  const router = useRouter();
  const { planId, period = "monthly" } = useLocalSearchParams<{
    planId: string;
    period: "monthly" | "yearly";
  }>();
  const activeDid = useAuthStore((s) => s.activeDid) || "did:idif:local-user";

  const plan = PLANS[planId as string] ?? PLANS.Creator;
  const billingPeriod = (period === "yearly" ? "yearly" : "monthly") as
    | "monthly"
    | "yearly";
  const price =
    billingPeriod === "yearly" ? plan.priceYearly : plan.priceMonthly;
  const amountBig = Math.round(price / USD_PER_BIG);
  const memo = `${SUBSCRIPTION_MEMO_PREFIX}:${plan.id}`;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [txRef, setTxRef] = useState("");
  const [loading, setLoading] = useState(false);
  const { submission, setSubmission } = useSubmissionStatus();
  const [resultError, setResultError] = useState<string | undefined>();

  // Hooks must run before this early return (plan purchases are hidden in the
  // Play build, but the route can still be opened by a deep link).
  if (PLAN_PURCHASE_MODE === 'none') {
    return (
      <SafeAreaView className="flex-1 bg-[#14110C]">
        <Header title={t("billing.title", "Plans & Billing")} showBack />
        <View className="flex-1 items-center justify-center p-6">
          <Text className="text-stone-300 text-center text-sm leading-6 mb-6">
            {t("billing9.noSubscribeAvailable", "Subscriptions are not available on this platform.")}
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            className="px-6 py-3 rounded-xl bg-stone-900 border border-stone-800"
          >
            <Text className="text-amber-400 text-sm font-semibold">
              {t("common.back", "Back")}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Live wallet hand-off. A release build never fabricates a reference.
  const handleOpenWallet = async () => {
    try {
      setLoading(true);
      const res = await walletService.openWallet({
        address: PLATFORM_ADDRESS,
        token: "BIG",
        amount: amountBig,
        memo,
      });
      if (res.opened) return;
      if (res.simulated) {
        setTxRef(res.txRef);
        return;
      }
      Alert.alert(
        t("billing.noWalletTitle", "No compatible wallet installed"),
        t(
          "billing.noWalletMsg",
          "Install a compatible wallet app, or copy the payment details above and send the transfer manually.",
        ),
      );
    } catch (err: any) {
      setResultError(err?.message || "Wallet handoff failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndAnchor = async () => {
    if (!txRef.trim()) return;
    setLoading(true);
    setResultError(undefined);
    try {
      if (isBackendLive) {
        const verification = await settlementService.verify({
          txRef: txRef.trim(),
          toAddress: PLATFORM_ADDRESS,
          token: "BIG",
          amount: amountBig,
          memo,
        });
        if (!verification.settled) {
          setSubmission(null);
          setResultError(verification.reason);
          setStep(3);
          return;
        }
        // The backend owns the entitlement gate: it only activates a plan
        // whose payment reference is verified for this DID and plan.
        await verifyPlanPayment({
          txRef: txRef.trim(),
          planId: plan.id,
          amount: amountBig,
          period: billingPeriod,
        });
      }

      const res = await chainService.anchor("subscription", {
        subscriber: activeDid,
        tier: plan.id,
        billing: billingPeriod,
        periodEnd: nextPeriodEnd(billingPeriod),
        txRef: txRef.trim(),
        status: "active",
      });

      if (res.status === "rejected") {
        const record = chainService.getStatus(res.txid);
        setSubmission(null);
        setResultError(
          record?.rejectReason ||
            "Subscription record rejected by chain validator.",
        );
      } else {
        setSubmission(res);
      }
      setStep(3);
    } catch (err: any) {
      setSubmission(null);
      setResultError(err?.message || "Failed to anchor subscription.");
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header
        title={t("billing.subscribeTitle", "Upgrade Plan")}
        showBack
        onBack={() => {
          if (step > 1 && step < 3) setStep((s) => (s - 1) as any);
          else router.back();
        }}
      />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Step Indicator */}
        <View className="flex-row items-center justify-center gap-2 py-3 px-6">
          {[1, 2, 3].map((s) => (
            <View key={s} className="flex-row items-center gap-2">
              <View
                className={`w-6 h-6 rounded-full items-center justify-center ${
                  step === s
                    ? "bg-amber-500"
                    : step > s
                      ? "bg-emerald-500"
                      : "bg-[#25211B] border border-[#35302A]"
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    step >= s ? "text-[#14110C]" : "text-[#7A7265]"
                  }`}
                >
                  {s}
                </Text>
              </View>
              {s < 3 && (
                <View
                  className={`w-8 h-0.5 ${
                    step > s ? "bg-emerald-500" : "bg-[#35302A]"
                  }`}
                />
              )}
            </View>
          ))}
        </View>

        {step === 1 && (
          <SubscribeSummary
            plan={plan}
            billingPeriod={billingPeriod}
            onContinue={() => setStep(2)}
            onCancel={() => router.back()}
          />
        )}

        {step === 2 && (
          <View className="p-4">
            <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-4">
              <Text className="text-white text-base font-bold mb-3">
                {t("billing.paymentDetails", "Settlement Handoff")}
              </Text>

              <View className="mb-3">
                <Text className="text-[#A39B8F] text-xs mb-1">
                  {t("billing.recipientAddress", "Platform Address")}
                </Text>
                <Text className="text-white text-xs font-mono select-all">
                  {shortenHash(PLATFORM_ADDRESS, 10)}
                </Text>
              </View>

              <View className="mb-3">
                <Text className="text-[#A39B8F] text-xs mb-1">
                  {t("billing.amountDue", "Amount Due")}
                </Text>
                <Text className="text-primary/90 text-lg font-bold">
                  {amountBig} BIG (${price} USD)
                </Text>
              </View>

              <View className="mb-1">
                <Text className="text-[#A39B8F] text-xs mb-1">
                  {t("billing.requiredMemo", "Required Memo")}
                </Text>
                <Text className="text-white text-xs font-mono bg-[#1D1A16] p-2 rounded-lg border border-[#35302A]">
                  {memo}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleOpenWallet}
              disabled={loading}
              className="flex-row items-center justify-center gap-2 py-3.5 rounded-xl bg-[#25211B] border border-amber-500/50 mb-5 active:bg-[#35302A]"
            >
              <Icon icon={ExternalLink} size={16} color="#E0A01B" />
              <Text className="text-primary/90 font-bold text-sm">
                {t("billing.openInWallet", "Open in External Wallet")}
              </Text>
            </TouchableOpacity>

            <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-5">
              <Text className="text-white text-sm font-bold mb-2">
                {t("billing.txRefLabel", "Transaction Reference")}
              </Text>
              <TextInput
                value={txRef}
                onChangeText={setTxRef}
                placeholder="0x… / transaction hash"
                placeholderTextColor="#7A7265"
                className="w-full bg-[#1D1A16] border border-[#35302A] rounded-xl px-3 py-2.5 text-white text-xs font-mono mb-2"
                autoCapitalize="none"
              />
              <Text className="text-[#7A7265] text-[11px]">
                {t(
                  "billing.txRefHint",
                  "Paste the transaction reference returned by your wallet after the transfer.",
                )}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleVerifyAndAnchor}
              disabled={loading || !txRef.trim()}
              className={`w-full py-3.5 rounded-xl items-center justify-center flex-row gap-2 ${
                loading || !txRef.trim()
                  ? "bg-amber-500/40"
                  : "bg-amber-500 active:bg-amber-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#14110C" size="small" />
              ) : (
                <>
                  <Icon icon={ShieldCheck} size={16} color="#14110C" />
                  <Text className="text-[#14110C] font-bold text-sm">
                    {t("billing.verifyAndAnchor", "Verify & Activate")}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {step === 3 && (
          <SubscribeResult
            success={submission?.status === 'confirmed'}
            pending={submission?.status === 'pending'}
            planName={plan.name}
            errorMessage={resultError}
            txRef={txRef}
            onFinish={() => router.replace("/(tabs)/profile/billing" as any)}
            onRetry={() => setStep(2)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
