import React from "react";
import { View, Text, Pressable } from "react-native";
import { PlanDefinition, USD_PER_BIG } from "../../../constants/config";
import { useT } from "@/hooks/useT";
import { PlanFeatureList } from "./PlanFeatureList";

interface PlanCardProps {
  plan: PlanDefinition;
  billingPeriod: "monthly" | "yearly";
  isCurrent: boolean;
  onSelect: () => void;
}

export function PlanCard({
  plan,
  billingPeriod,
  isCurrent,
  onSelect,
}: PlanCardProps) {
  const { t } = useT();
  const price =
    billingPeriod === "yearly" ? plan.priceYearly : plan.priceMonthly;
  const bigEquivalent = Math.round(price / USD_PER_BIG);
  const periodLabel =
    billingPeriod === "yearly" ? t("billing.yearly") : t("billing.monthly");

  return (
    <View
      className={`p-4 rounded-2xl mb-4 bg-[#25211B] border ${
        isCurrent ? "border-amber-500" : "border-[#35302A]"
      }`}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-white text-lg font-bold">{plan.name}</Text>
        {isCurrent && (
          <View className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40">
            <Text className="text-primary/90 text-xs font-semibold">
              {t("billing.currentPlan")}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-row items-baseline mb-1">
        <Text className="text-white text-2xl font-extrabold">${price}</Text>
        <Text className="text-[#A39B8F] text-xs ml-1.5 font-medium">
          / {periodLabel.toLowerCase()}
        </Text>
      </View>

      {price > 0 && (
        <Text className="text-[#A39B8F] text-xs mb-3">
          ≈ {bigEquivalent} BIG
        </Text>
      )}

      {billingPeriod === "yearly" && price > 0 && (
        <View className="mb-3 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 self-start">
          <Text className="text-primary/90 text-[11px] font-medium">
            {t("billing.yearlyDiscountNote", "10% off with yearly billing")}
          </Text>
        </View>
      )}

      <View className="my-2 border-t border-[#35302A]" />

      <PlanFeatureList features={plan.features} />

      {!plan.priceConfirmed && price > 0 && (
        <Text className="text-[#7A7265] text-[11px] italic mt-2">
          {t(
            "billing.projectedPriceFootnote",
            "Projected price; subject to change",
          )}
        </Text>
      )}

      <Pressable
        onPress={onSelect}
        disabled={isCurrent}
        className={`mt-4 py-3 rounded-xl items-center justify-center ${
          isCurrent
            ? "bg-[#1D1A16] border border-[#35302A]"
            : "bg-amber-500 active:bg-amber-600"
        }`}
      >
        <Text
          className={`font-semibold text-sm ${
            isCurrent ? "text-[#7A7265]" : "text-[#14110C]"
          }`}
        >
          {isCurrent
            ? t("billing.currentPlan")
            : t("billing.subscribeNow", "Subscribe")}
        </Text>
      </Pressable>
    </View>
  );
}
