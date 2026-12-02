import React from "react";
import { View, Text, Pressable } from "react-native";
import { ModelTag } from "@/components/ui/ModelTag";
import { useRouter } from "expo-router";
import type { CampaignSearchResult } from "@/utils/search";

interface CampaignResultRowProps {
  campaign: CampaignSearchResult;
  last?: boolean;
}

export function CampaignResultRow({ campaign, last }: CampaignResultRowProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(`/funding/campaign/${campaign.id}` as any)}
      className={`py-3 flex-row items-center justify-between active:bg-surface/40 ${
        !last ? "border-b border-border/30" : ""
      }`}
    >
      <View className="flex-1 mr-3">
        <View className="flex-row items-center gap-2 mb-1">
          <Text
            className="text-sm font-semibold text-text flex-1"
            numberOfLines={1}
          >
            {campaign.title}
          </Text>
          <ModelTag model={campaign.model} size="sm" />
        </View>

        {/* Progress bar */}
        <View className="w-full bg-border/40 h-1.5 rounded-full overflow-hidden my-1">
          <View
            className="h-full bg-amber-400rounded-full"
            style={{ width: `${Math.min(100, campaign.progressPercent)}%` }}
          />
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-muted">
            {campaign.raised.toLocaleString()} /{" "}
            {campaign.goal.toLocaleString()} {campaign.currency} (
            {campaign.progressPercent}%)
          </Text>
          <Text className="text-xs text-primary font-medium">
            {campaign.daysLeft > 0 ? `${campaign.daysLeft} days left` : "Ended"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
