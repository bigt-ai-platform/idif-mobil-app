import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, SupporterRow, EmptyState } from "@/components/ui";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { PostUpdateSheet } from "@/components/features/funding/PostUpdateSheet";
import { FundsReceivedSheet } from "@/components/features/funding/FundsReceivedSheet";
import { formatRelativeTime } from "@/utils/format";
import { useT } from "@/hooks/useT";

export default function CampaignBackersScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const [activeTab, setActiveTab] = useState<"backers" | "updates">("backers");
  const [showPostUpdate, setShowPostUpdate] = useState(false);
  const [showFundsReceived, setShowFundsReceived] = useState(false);

  const campaign = state.campaigns.find((c) => c.id === id);
  const isCreator = campaign?.creatorDid === activeDid;

  const pledges = state.pledges.filter((p) => p.to === id);
  const updates = state.campaignUpdates.filter(
    (u) => u.payload.campaignId === id,
  );

  const verifiedPledges = pledges.filter(
    (p) => p.status === "confirmed" && p.payload.settlementVerified,
  );
  const pendingPledges = pledges.filter(
    (p) => p.status === "pending" || !p.payload.settlementVerified,
  );

  if (!campaign) {
    return (
      <Screen padded className="justify-center items-center bg-stone-950">
        <Text className="text-white font-bold mb-4"><T k="auto.d508862095">{"Campaign Not Found"}</T></Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-amber-500 px-5 py-2.5 rounded-xl"
        >
          <Text className="text-stone-950 font-bold"><T k="auto.f03e2d0768">{"Go Back"}</T></Text>
        </TouchableOpacity>
      </Screen>
    );
  }

  return (
    <Screen padded={false} className="flex-1 bg-stone-950">
      <View className="px-4 py-3 bg-stone-950 border-b border-stone-800 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.back()}
          className="min-h-[44px] justify-center px-1"
        >
          <Text className="text-primary/90 font-semibold text-sm">
            ← {t("common.back", "Back")}
          </Text>
        </TouchableOpacity>
        <Text
          className="text-sm font-bold text-white flex-1 mx-2"
          numberOfLines={1}
        >
          {campaign.title}
        </Text>
        {isCreator && (
          <TouchableOpacity
            onPress={() => setShowFundsReceived(true)}
            className="bg-stone-900 border border-amber-600/50 px-2.5 py-1.5 rounded-lg min-h-[36px] justify-center"
          >
            <Text className="text-xs font-semibold text-primary/90"><T k="funding.fundsReceived">{"Funds Received"}</T></Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs Row */}
      <View className="flex-row border-b border-stone-800 bg-stone-950 px-4">
        <TouchableOpacity
          onPress={() => setActiveTab("backers")}
          className={`flex-1 py-3 items-center border-b-2 min-h-[44px] justify-center ${
            activeTab === "backers" ? "border-amber-500" : "border-transparent"
          }`}
        >
          <Text
            className={`text-xs font-bold ${activeTab === "backers" ? "text-primary/90" : "text-stone-400"}`}
          >
            Backers ({pledges.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab("updates")}
          className={`flex-1 py-3 items-center border-b-2 min-h-[44px] justify-center ${
            activeTab === "updates" ? "border-amber-500" : "border-transparent"
          }`}
        >
          <Text
            className={`text-xs font-bold ${activeTab === "updates" ? "text-primary/90" : "text-stone-400"}`}
          >
            Updates & Messages ({updates.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {activeTab === "backers" && (
          <View>
            {/* Summary card */}
            <View className="p-4 bg-stone-900 border border-stone-800 rounded-2xl mb-4 flex-row justify-between">
              <View>
                <Text className="text-xs text-stone-400"><T k="auto.9ffb02ae8a">{"Verified Settlements"}</T></Text>
                <Text className="text-lg font-bold text-emerald-400">
                  ${campaign.raised.toLocaleString()} ({verifiedPledges.length})
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-xs text-stone-400"><T k="auto.9ed3db3dda">{"Pending Transfers"}</T></Text>
                <Text className="text-lg font-bold text-primary/90">
                  ${campaign.pending.toLocaleString()} ({pendingPledges.length})
                </Text>
              </View>
            </View>

            {pledges.length === 0 ? (
              <EmptyState
                title="No Backers Yet"
                description="Backers will appear here once pledges are created."
                icon="user"
              />
            ) : (
              pledges.map((p) => (
                <SupporterRow
                  key={p.txid}
                  did={p.from}
                  amount={p.payload.amount}
                  currency={p.payload.currency}
                  timestamp={p.ts}
                  isAnon={p.payload.anon}
                  viewerDid={activeDid}
                  settlementVerified={p.payload.settlementVerified}
                />
              ))
            )}
          </View>
        )}

        {activeTab === "updates" && (
          <View>
            {isCreator && (
              <TouchableOpacity
                onPress={() => setShowPostUpdate(true)}
                className="mb-4 bg-amber-500 py-3 rounded-xl items-center justify-center min-h-[44px]"
              >
                <Text className="text-stone-950 font-bold text-sm"><T k="auto.fe180a2d2d">{"+ Post Update to Backers"}</T></Text>
              </TouchableOpacity>
            )}

            {updates.length === 0 ? (
              <EmptyState
                title="No Updates Yet"
                description="Creator updates and backer notifications will appear here."
                icon="sparkles"
              />
            ) : (
              updates.map((u) => (
                <View
                  key={u.txid}
                  className="p-4 bg-stone-900 border border-stone-800 rounded-xl mb-3"
                >
                  <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-sm font-bold text-white flex-1 mr-2">
                      {u.payload.title}
                    </Text>
                    <Text className="text-[10px] text-stone-400">
                      {formatRelativeTime(u.payload.ts || u.ts)}
                    </Text>
                  </View>
                  <Text className="text-xs text-stone-300 leading-relaxed">
                    {u.payload.body}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <PostUpdateSheet
        campaignId={campaign.id}
        visible={showPostUpdate}
        onClose={() => setShowPostUpdate(false)}
      />
      {showFundsReceived && (
        <FundsReceivedSheet
          campaign={campaign}
          onClose={() => setShowFundsReceived(false)}
        />
      )}
    </Screen>
  );
}
