import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import type { ProjectedCampaign } from "@/domain/projectors";
import { ModelTag } from "./ModelTag";
import { FundingProgress } from "./FundingProgress";
import { CountdownText } from "./CountdownText";
import { ChainStatusBadge } from "./ChainStatusBadge";
import { shortenHash } from "@/utils/format";
import { useT } from "@/hooks/useT";

export interface CampaignCardProps {
  campaign: ProjectedCampaign;
  onPress: () => void;
  recordStatus?: "pending" | "confirmed" | "rejected";
}

export function CampaignCard({
  campaign,
  onPress,
  recordStatus = "confirmed",
}: CampaignCardProps): React.JSX.Element {
  const { t } = useT();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="bg-stone-900 border border-stone-800 rounded-2xl p-4 mb-3"
      accessibilityRole="button"
      accessibilityLabel={`Campaign: ${campaign.title}`}
    >
      {/* Cover / Fallback Header */}
      {campaign.coverUrl ? (
        <Image
          source={{ uri: campaign.coverUrl }}
          className="w-full h-36 rounded-xl mb-3 bg-stone-800"
          resizeMode="cover"
        />
      ) : (
        <View className="w-full h-24 rounded-xl mb-3 bg-stone-800/80 items-center justify-center border border-stone-700/50">
          <Text className="text-stone-500 font-semibold text-sm"><T k="auto.b3a819a96a">{"No cover image"}</T></Text>
        </View>
      )}

      {/* Tags and Status row */}
      <View className="flex-row items-center justify-between mb-2">
        <ModelTag model={campaign.model} size="sm" />
        <View className="flex-row items-center gap-1.5">
          {recordStatus !== "confirmed" && (
            <ChainStatusBadge status={recordStatus} />
          )}
          <CountdownText
            deadline={campaign.deadline}
            status={campaign.status}
            closedReason={campaign.closedReason}
          />
        </View>
      </View>

      {/* Title & Creator */}
      <Text className="text-base font-bold text-white mb-1" numberOfLines={2}>
        {campaign.title}
      </Text>
      <Text className="text-xs text-stone-400 mb-3" numberOfLines={1}>
        {t("funding.campaign.byCreator", "by")}{" "}
        {shortenHash(campaign.creatorDid, 5)}
      </Text>

      {/* Progress Bar */}
      <View className="mb-3">
        <FundingProgress
          progressPercent={campaign.progressPercent}
          height={6}
        />
      </View>

      {/* Metrics Row */}
      <View className="flex-row items-center justify-between pt-1 border-t border-stone-800/80">
        <View>
          <Text className="text-xs text-stone-400">
            {t("funding.campaign.raised", "Raised")}
          </Text>
          <Text className="text-sm font-bold text-primary/80">
            ${campaign.raised.toLocaleString()}
            <Text className="text-xs font-normal text-stone-400">
              {" "}
              / ${campaign.goal.toLocaleString()}
            </Text>
          </Text>
        </View>

        <View className="items-end">
          <Text className="text-xs text-stone-400">
            {t("funding.campaign.backers", "Backers")}
          </Text>
          <Text className="text-sm font-semibold text-stone-200">
            {campaign.backersCount}
          </Text>
        </View>
      </View>

      {/* Pending pledge hint if any */}
      {campaign.pending > 0 && (
        <View className="mt-2 bg-amber-950/30 border border-amber-800/40 rounded-lg px-2.5 py-1">
          <Text className="text-[11px] text-primary/90">
            {t(
              "funding.campaign.pendingPledges",
              "+${{amount}} pending settlement",
              {
                amount: campaign.pending.toLocaleString(),
              },
            )}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
