import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { PlanDefinition, USD_PER_BIG } from "../../../constants/config";
import { nextPeriodEnd } from "../../../utils/entitlements";
import { formatDate } from "../../../utils/format";
import { useT } from "@/hooks/useT";
import { Icon } from "../../ui/Icon";
import { Check, ShieldCheck, HardDrive, Sparkles } from "lucide-react-native";

interface SubscribeSummaryProps {
  plan: PlanDefinition;
  billingPeriod: "monthly" | "yearly";
  onContinue: () => void;
  onCancel: () => void;
}

export function SubscribeSummary({
  plan,
  billingPeriod,
  onContinue,
  onCancel,
}: SubscribeSummaryProps) {
  const { t } = useT();
  const price =
    billingPeriod === "yearly" ? plan.priceYearly : plan.priceMonthly;
  const bigEquivalent = Math.round(price / USD_PER_BIG);
  const nextEnd = nextPeriodEnd(billingPeriod);

  return (
    <View className="p-4">
      <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-4">
        <Text className="text-[#A39B8F] text-xs uppercase tracking-wider mb-1">
          {t("billing.selectedPlan", "Selected Plan")}
        </Text>
        <Text className="text-white text-2xl font-extrabold mb-1">
          {plan.name}
        </Text>
        <View className="flex-row items-baseline gap-2 mb-3">
          <Text className="text-primary/90 text-xl font-bold">
            ${price} USD
          </Text>
          <Text className="text-[#A39B8F] text-xs">≈ {bigEquivalent} BIG</Text>
          <Text className="text-[#7A7265] text-xs capitalize">
            / {billingPeriod}
          </Text>
        </View>

        <View className="pt-3 border-t border-[#35302A]">
          <View className="flex-row justify-between mb-2">
            <Text className="text-[#A39B8F] text-xs">
              {t("billing.nextPeriodEnd", "Valid until")}
            </Text>
            <Text className="text-white text-xs font-semibold">
              {formatDate(nextEnd)}
            </Text>
          </View>
        </View>
      </View>

      <Text className="text-white text-sm font-bold mb-3 px-1">
        {t("billing.entitlementsGained", "Entitlements unlocked")}
      </Text>

      <View className="p-4 rounded-2xl bg-[#1D1A16] border border-[#35302A] mb-6 gap-3">
        <View className="flex-row items-center gap-3">
          <Icon icon={HardDrive} size={18} color="#E0A01B" />
          <Text className="text-[#D3CBBF] text-sm">
            {plan.storageQuotaGb} GB{" "}
            {t("billing.storage", "encrypted cloud storage")}
          </Text>
        </View>
        {plan.canCreateCampaign && (
          <View className="flex-row items-center gap-3">
            <Icon icon={Sparkles} size={18} color="#E0A01B" />
            <Text className="text-[#D3CBBF] text-sm">
              {t(
                "billing.campaignAccess",
                "Campaign creation & funding access",
              )}
            </Text>
          </View>
        )}
        {plan.premiumMatching && (
          <View className="flex-row items-center gap-3">
            <Icon icon={ShieldCheck} size={18} color="#E0A01B" />
            <Text className="text-[#D3CBBF] text-sm">
              {t("billing.premiumMatching", "AI & Investor premium matching")}
            </Text>
          </View>
        )}
      </View>

      <View className="gap-2">
        <TouchableOpacity
          onPress={onContinue}
          className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
        >
          <Text className="text-[#14110C] font-bold text-sm">
            {t("billing.continueToPayment", "Continue to Payment")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onCancel}
          className="w-full py-3 rounded-xl bg-transparent items-center justify-center"
        >
          <Text className="text-[#A39B8F] text-sm">
            {t("common.cancel", "Cancel")}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
