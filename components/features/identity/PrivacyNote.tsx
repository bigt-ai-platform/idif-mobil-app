import React from "react";
import { View, Text } from "react-native";
import { useT } from "@/hooks/useT";
import { Icon } from "../../ui/Icon";
import { ShieldAlert } from "lucide-react-native";

export function PrivacyNote() {
  const { t } = useT();

  return (
    <View className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 mb-4">
      <View className="flex-row items-center gap-2 mb-1.5">
        <Icon icon={ShieldAlert} size={16} color="#E0A01B" />
        <Text className="text-primary/90 text-xs font-bold uppercase tracking-wider">
          {t("identity.privacyTitle", "Zero-Knowledge Privacy")}
        </Text>
      </View>
      <Text className="text-[#D3CBBF] text-xs leading-4">
        {t(
          "identity.privacyNote",
          "IDIF utilizes zero-knowledge identity assertions. Your passport, national ID, and biometric data never touch our servers or the distributed ledger. Only validity and accreditation level are certified.",
        )}
      </Text>
    </View>
  );
}
