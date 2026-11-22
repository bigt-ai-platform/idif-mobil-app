import React from "react";
import { View, Text } from "react-native";
import { Avatar } from "./Avatar";
import { shortenHash } from "@/utils/format";
import { formatRelativeTime } from "@/utils/format";
import { maskSupporter } from "@/domain/projectors";
import { useT } from "@/hooks/useT";

export interface SupporterRowProps {
  did: string;
  amount: number;
  currency?: string;
  timestamp: string;
  isAnon?: boolean;
  viewerDid?: string;
  settlementVerified?: boolean;
}

export function SupporterRow({
  did,
  amount,
  currency = "BIG",
  timestamp,
  isAnon = false,
  viewerDid,
  settlementVerified = true,
}: SupporterRowProps): React.JSX.Element {
  const { t } = useT();

  const isSelf = Boolean(viewerDid && viewerDid === did);
  const displayName = maskSupporter(did, isAnon, viewerDid);
  const isMasked = displayName === "Anonymous";

  const formattedDid = isMasked
    ? t("funding.supporter.anonymous", "Anonymous")
    : isSelf
      ? `${shortenHash(did, 4)} (${t("funding.supporter.you", "You")})`
      : shortenHash(did, 4);

  return (
    <View className="flex-row items-center justify-between py-3 border-b border-stone-800/80">
      <View className="flex-row items-center gap-3 flex-1 mr-2">
        <Avatar name={isMasked ? "?" : did.slice(-4)} size="sm" />
        <View className="flex-1">
          <Text className="text-sm font-semibold text-white" numberOfLines={1}>
            {formattedDid}
          </Text>
          <Text className="text-xs text-stone-400">
            {formatRelativeTime(timestamp)}
          </Text>
        </View>
      </View>

      <View className="items-end">
        <Text className="text-sm font-bold text-primary/90">
          +{amount.toLocaleString()} {currency}
        </Text>
        {!settlementVerified && (
          <Text className="text-[10px] text-primary-500 font-medium">
            {t("funding.status.pending", "Pending")}
          </Text>
        )}
      </View>
    </View>
  );
}
