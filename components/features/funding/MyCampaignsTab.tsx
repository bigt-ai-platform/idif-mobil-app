import React, { useState } from "react";
import { View, Text, TouchableOpacity, FlatList } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ProjectedCampaign } from "@/domain/projectors";
import { CampaignCard } from "@/components/ui/CampaignCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { FundsReceivedSheet } from "./FundsReceivedSheet";
import { useT } from "@/hooks/useT";

export interface MyCampaignsTabProps {
  campaigns: ProjectedCampaign[];
  creatorDid: string;
}

export function MyCampaignsTab({
  campaigns,
  creatorDid,
}: MyCampaignsTabProps): React.JSX.Element {
  const { t } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomTabBarHeight = 80 + insets.bottom;
  const [selectedForFunds, setSelectedForFunds] =
    useState<ProjectedCampaign | null>(null);

  const myCampaigns = campaigns.filter((c) => c.creatorDid === creatorDid);

  return (
    <View className="flex-1 bg-stone-950">
      <FlatList
        data={myCampaigns}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: bottomTabBarHeight + 72,
        }}
        renderItem={({ item }) => (
          <View className="mb-4">
            <CampaignCard
              campaign={item}
              onPress={() => router.push(`/funding/campaign/${item.id}` as any)}
            />
            {/* Quick Actions Row */}
            <View className="flex-row gap-2 mt-[-6px] px-2 flex-wrap">
              <TouchableOpacity
                onPress={() =>
                  router.push(`/funding/backers/${item.id}` as any)
                }
                className="flex-1 min-h-[44px] bg-stone-900 border border-stone-700 rounded-xl items-center justify-center px-3"
              >
                <Text className="text-xs font-semibold text-stone-200">
                  {t("funding.viewBackers", "View backers")}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedForFunds(item)}
                className="flex-1 min-h-[44px] bg-stone-900 border border-amber-600/40 rounded-xl items-center justify-center px-3"
              >
                <Text className="text-xs font-semibold text-primary/90">
                  {t("funding.fundsReceived", "Funds Received")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title={t("funding.noCampaigns", "No campaigns yet")}
            description="Create your first campaign to raise capital for your registered IP."
          />
        }
      />

      {/* Floating 'Start a campaign' Primary Action */}
      <View
        className="absolute left-4 right-4"
        style={{ bottom: bottomTabBarHeight + 16 }}
      >
        <TouchableOpacity
          onPress={() => router.push("/funding/create" as any)}
          className="bg-amber-500 rounded-xl py-3.5 items-center justify-center min-h-[48px] shadow-lg active:scale-98"
          accessibilityRole="button"
          accessibilityLabel="Start a campaign"
        >
          <Text className="text-stone-950 font-bold text-base">
            + {t("funding.startCampaign", "Start a campaign")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Funds Received Modal */}
      {selectedForFunds && (
        <FundsReceivedSheet
          campaign={selectedForFunds}
          onClose={() => setSelectedForFunds(null)}
        />
      )}
    </View>
  );
}
