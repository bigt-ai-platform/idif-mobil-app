import React from "react";
import { View, Text } from "react-native";
import { useT } from "@/hooks/useT";
import { Icon } from "../../ui/Icon";
import { Check } from "lucide-react-native";

export function UnlockList() {
  const { t } = useT();

  const basicPerks = [
    t("identity.perkBasic1", "Publish crowdfunding campaigns"),
    t("identity.perkBasic2", "Collect licensing royalties"),
    t("identity.perkBasic3", "Execute project contracts & payouts"),
  ];

  const accreditedPerks = [
    t(
      "identity.perkAccredited1",
      "Launch & back equity crowdfunding campaigns",
    ),
    t("identity.perkAccredited2", "Uncapped investment allocations"),
    t("identity.perkAccredited3", "Verified Investor profile badge"),
  ];

  return (
    <View className="mb-4 gap-3">
      <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A]">
        <View className="flex-row items-center justify-between mb-2.5">
          <Text className="text-emerald-400 text-xs font-bold uppercase tracking-wider">
            {t("identity.tierBasic", "Basic Verification")}
          </Text>
        </View>
        <View className="gap-2">
          {basicPerks.map((perk, i) => (
            <View key={i} className="flex-row items-center gap-2">
              <Icon icon={Check} size={14} color="#10B981" />
              <Text className="text-[#D3CBBF] text-xs">{perk}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A]">
        <View className="flex-row items-center justify-between mb-2.5">
          <Text className="text-primary/90 text-xs font-bold uppercase tracking-wider">
            {t("identity.tierAccredited", "Accredited Verification")}
          </Text>
        </View>
        <View className="gap-2">
          {accreditedPerks.map((perk, i) => (
            <View key={i} className="flex-row items-center gap-2">
              <Icon icon={Check} size={14} color="#E0A01B" />
              <Text className="text-[#D3CBBF] text-xs">{perk}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
