import React from "react";
import { View, Text } from "react-native";
import { SignedRecord } from "../../../types/records";
import { SYSTEM_ISSUER_DID } from "../../../constants/config";
import { formatDate, shortenHash } from "../../../utils/format";
import { useT } from "@/hooks/useT";
import { useNow } from "@/hooks/useNow";
import { Icon } from "../../ui/Icon";
import { CopyRow } from "../../ui/CopyRow";
import { ShieldCheck, ShieldAlert, Shield } from "lucide-react-native";

interface KycStatusBlockProps {
  attestation?: SignedRecord<"kyc-attestation">;
}

export function KycStatusBlock({ attestation }: KycStatusBlockProps) {
  const { t } = useT();

  const tier = attestation?.payload?.tier ?? "unverified";
  const isVerified = Boolean(attestation);
  const now = useNow();
  const isExpired = attestation
    ? Date.parse(attestation.payload.expiresAt) <= now
    : false;

  const badgeColor =
    tier === "accredited"
      ? "bg-amber-500/20 border-amber-500 text-primary/90"
      : tier === "basic"
        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
        : "bg-stone-800 border-stone-700 text-[#A39B8F]";

  return (
    <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-4">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View
            className={`w-10 h-10 rounded-full items-center justify-center ${
              isVerified ? "bg-amber-500/15" : "bg-stone-800"
            }`}
          >
            <Icon
              icon={
                tier === "accredited"
                  ? ShieldCheck
                  : isVerified
                    ? Shield
                    : ShieldAlert
              }
              size={22}
              color={
                tier === "accredited"
                  ? "#E0A01B"
                  : isVerified
                    ? "#10B981"
                    : "#A39B8F"
              }
            />
          </View>
          <View className="flex-1">
            <Text
              className="text-white text-base font-bold capitalize"
              numberOfLines={1}
            >
              {isVerified
                ? `${tier} Verification`
                : t("identity.unverified", "Unverified")}
            </Text>
            <Text className="text-[#A39B8F] text-xs" numberOfLines={2}>
              {isExpired
                ? t("identity.expired", "Attestation expired")
                : attestation
                  ? `${t("identity.expires", "Expires")}: ${formatDate(attestation.payload.expiresAt)}`
                  : t(
                      "identity.noAttestation",
                      "No identity attestation found",
                    )}
            </Text>
          </View>
        </View>

        <View
          className={`px-2.5 py-1 rounded-full border ${badgeColor.split(" ").slice(0, 2).join(" ")}`}
        >
          <Text
            className={`text-[11px] font-bold uppercase ${badgeColor.split(" ").slice(2).join(" ")}`}
          >
            {tier}
          </Text>
        </View>
      </View>

      {attestation && (
        <View className="pt-2 border-t border-[#35302A]">
          <CopyRow
            label={t("identity.hash", "Attestation Hash")}
            value={attestation.payload.attestationHash}
            truncateLength={6}
          />
          <CopyRow
            label={t("identity.issuer", "Issuer")}
            value={SYSTEM_ISSUER_DID}
            truncateLength={8}
          />
        </View>
      )}
    </View>
  );
}
