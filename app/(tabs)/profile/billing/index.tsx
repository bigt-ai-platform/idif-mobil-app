import { T } from '@/components/ui/T';
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  Modal,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Header } from "../../../../components/ui/Header";
import {
  CurrentPlanBlock,
  BillingSegments,
  BillingPeriodSwitch,
  PlanCard,
  InvoiceRow,
  PaymentRequestRow,
  RequestToggle,
  RenewBanner,
} from "../../../../components/features/billing";
import { QRCard } from "../../../../components/ui/QRCard";
import { PLANS, PlanDefinition, PLAN_PURCHASE_MODE, USD_PER_BIG } from "../../../../constants/config";
import { useIdifState } from "../../../../hooks/useIdifState";
import { useAuthStore } from "../../../../store/authStore";
import { getEntitlements } from "../../../../utils/entitlements";
import { useT } from "@/hooks/useT";
import { walletService } from "../../../../services/walletService";
import { chainService } from "../../../../services/chainService";
import { verifyPlanPayment } from "../../../../services/backend/api";
import { isBackendLive } from "../../../../services/backend/config";
import { buildPaymentRequestJson } from "@/lib/paymentRequest";
import { ProjectedPaymentRequest } from "../../../../domain/projectors";
import { Icon } from "../../../../components/ui/Icon";
import { Plus, X } from "lucide-react-native";

const TAB_BAR_HEIGHT = 80;

export default function BillingScreen() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const activeDid = useAuthStore((s) => s.activeDid) || "did:idif:local-user";
  const state = useIdifState();

  const [segment, setSegment] = useState<"plans" | "invoices">("plans");
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">(
    "monthly",
  );
  const [requestMode, setRequestMode] = useState<"received" | "sent">(
    "received",
  );
  const [selectedQrRequest, setSelectedQrRequest] =
    useState<ProjectedPaymentRequest | null>(null);

  const entitlements = getEntitlements(state.subscriptions, activeDid);
  const currentPlanDef = PLANS[entitlements.tier] ?? null;

  // Invoices for current persona
  const userInvoices = state.subscriptions.filter(
    (s) => s.payload.subscriber === activeDid || s.from === activeDid,
  );

  // Payment requests for current persona
  const userRequests = state.paymentRequests.filter((pr) =>
    requestMode === "received" ? pr.to === activeDid : pr.fromDid === activeDid,
  );

  const handleSubscribe = (plan: PlanDefinition) => {
    router.push({
      pathname: "/(tabs)/profile/billing/subscribe" as any,
      params: { planId: plan.id, period: billingPeriod },
    });
  };

  const handlePayRequest = async (req: ProjectedPaymentRequest) => {
    try {
      const res = await walletService.openWallet({
        address: req.fromDid,
        token: req.token,
        amount: req.amount,
        memo: req.memo || `REQ-${req.id}`,
      });
      if (res.opened) {
        Alert.alert(
          t("billing.walletOpened", "External wallet opened for payment."),
        );
      } else if (res.simulated) {
        Alert.alert(
          t("billing.paymentSent", "Payment sent in wallet"),
          `TxRef: ${res.txRef}`,
        );
      } else {
        Alert.alert(
          t("billing.noWalletTitle", "No compatible wallet installed"),
          t(
            "billing.noWalletMsg",
            "Install a compatible wallet app, or copy the payment details and send the transfer manually.",
          ),
        );
      }
    } catch (err: any) {
      Alert.alert(
        t("common.error", "Error"),
        err?.message || "Failed to pay request",
      );
    }
  };

  const handleCancelRequest = async (req: ProjectedPaymentRequest) => {
    Alert.alert(
      t("billing.cancelConfirmTitle", "Cancel Payment Request?"),
      t("billing.cancelConfirmMsg", "This will mark the request as cancelled."),
      [
        { text: t("common.cancel", "Cancel"), style: "cancel" },
        {
          text: t("billing.confirmCancel", "Yes, Cancel"),
          style: "destructive",
          onPress: async () => {
            try {
              await chainService.anchor("payment-request", {
                requestId: req.id,
                to: req.to,
                amount: req.amount,
                token: req.token,
                memo: req.memo,
                due: req.due,
                status: "cancelled",
              });
            } catch (err: any) {
              Alert.alert(t("common.error", "Error"), err?.message);
            }
          },
        },
      ],
    );
  };

  /** E2E/dev helper: anchor a real active subscription without a payment. */
  const handleActivateDemoPlan = async () => {
    if (process.env.EXPO_PUBLIC_E2E !== '1') return;
    try {
      const txRef = `DEMO-${Date.now().toString(36)}`;
      if (isBackendLive) {
        await verifyPlanPayment({
          txRef,
          planId: 'Freelancer',
          amount: Math.round(PLANS.Freelancer.priceMonthly / USD_PER_BIG),
        });
      }
      await chainService.anchor('subscription', {
        subscriber: activeDid,
        tier: 'Freelancer',
        billing: 'monthly',
        periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        txRef,
        status: 'active',
      }, { to: 'Freelancer' });
    } catch (err: any) {
      Alert.alert(t('common.error', 'Error'), err?.message ?? 'Could not activate demo plan');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t("billing.title", "Plans & Billing")} showBack />

      <ScrollView
        className="flex-1 px-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24,
        }}
      >
        <View className="py-2">
          {!entitlements.isExpired && PLAN_PURCHASE_MODE !== 'none' && (
            <RenewBanner
              planName={entitlements.tier}
              onRenew={() => currentPlanDef && handleSubscribe(currentPlanDef)}
            />
          )}

          <CurrentPlanBlock
            entitlements={entitlements}
            onManage={PLAN_PURCHASE_MODE !== 'none' ? () => setSegment("plans") : undefined}
          />

          {process.env.EXPO_PUBLIC_E2E === '1' ? (
            <TouchableOpacity
              testID="demo-activate-plan"
              onPress={handleActivateDemoPlan}
              className="mb-4 rounded-xl border border-emerald-700 bg-emerald-950/40 px-4 py-3"
            >
              <Text className="text-xs font-bold text-emerald-300"><T k="auto.95ef38ff4a">{"E2E: Activate demo Freelancer plan"}</T></Text>
            </TouchableOpacity>
          ) : null}

          {PLAN_PURCHASE_MODE !== 'none' ? (
            <>
              <BillingSegments value={segment} onChange={setSegment} />
              {segment === "plans" && (
                <View>
                  <BillingPeriodSwitch
                    value={billingPeriod}
                    onChange={setBillingPeriod}
                  />
                  {Object.values(PLANS).map((plan) => (
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      billingPeriod={billingPeriod}
                      isCurrent={
                        entitlements.tier === plan.id && !entitlements.isExpired
                      }
                      onSelect={() => handleSubscribe(plan)}
                    />
                  ))}
                </View>
              )}
            </>
          ) : (
            <Text className="text-stone-400 text-xs mb-4">
              {t("billing9.readOnly", "Your plan and entitlements are shown below.")}
            </Text>
          )}

          {(PLAN_PURCHASE_MODE === 'none' || segment === "invoices") && (
            <View>
              {/* Invoices */}
              <Text className="text-white text-base font-bold mb-3 mt-1">
                {t("billing.invoices", "Invoices & Receipts")}
              </Text>
              {userInvoices.length === 0 ? (
                <View className="p-4 rounded-xl bg-[#25211B] border border-[#35302A] mb-5 items-center">
                  <Text className="text-[#A39B8F] text-xs">
                    {t("billing.noInvoices", "No invoices found.")}
                  </Text>
                </View>
              ) : (
                userInvoices.map((inv) => (
                  <InvoiceRow key={inv.txid} invoice={inv} />
                ))
              )}

              {/* Payment Requests */}
              <View className="flex-row items-center justify-between mt-4 mb-3">
                <Text className="text-white text-base font-bold">
                  {t("billing.paymentRequests", "Payment Requests")}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    router.push("/(tabs)/profile/billing/request" as any)
                  }
                  className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 active:bg-amber-600"
                >
                  <Icon icon={Plus} size={14} color="#14110C" />
                  <Text className="text-[#14110C] text-xs font-bold">
                    {t("billing.newRequest", "New Request")}
                  </Text>
                </TouchableOpacity>
              </View>

              <RequestToggle value={requestMode} onChange={setRequestMode} />

              {userRequests.length === 0 ? (
                <View className="p-4 rounded-xl bg-[#25211B] border border-[#35302A] mb-6 items-center">
                  <Text className="text-[#A39B8F] text-xs">
                    {t("billing.noRequests", "No payment requests.")}
                  </Text>
                </View>
              ) : (
                userRequests.map((req) => (
                  <PaymentRequestRow
                    key={req.id}
                    request={req}
                    mode={requestMode}
                    onPay={handlePayRequest}
                    onCancel={handleCancelRequest}
                    onShowQR={(r) => setSelectedQrRequest(r)}
                  />
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* QR Modal for Sent Payment Request */}
      <Modal
        visible={Boolean(selectedQrRequest)}
        transparent
        animationType="fade"
      >
        <View className="flex-1 bg-black/80 items-center justify-center p-4">
          <View className="w-full max-w-sm p-4 rounded-2xl bg-[#25211B] border border-[#35302A]">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white text-base font-bold">
                {t("billing.requestQR", "Payment Request QR")}
              </Text>
              <TouchableOpacity onPress={() => setSelectedQrRequest(null)}>
                <Icon icon={X} size={20} color="#A39B8F" />
              </TouchableOpacity>
            </View>
            {selectedQrRequest && (
              <QRCard
                title={`${selectedQrRequest.amount} ${selectedQrRequest.token}`}
                value={buildPaymentRequestJson({
                  address: selectedQrRequest.fromDid,
                  amount: selectedQrRequest.amount,
                  token: selectedQrRequest.token,
                  memo: selectedQrRequest.memo,
                })}
                subtitle={selectedQrRequest.memo || selectedQrRequest.id}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
