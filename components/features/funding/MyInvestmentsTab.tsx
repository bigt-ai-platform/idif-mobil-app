import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import type { ProjectedCampaign } from "@/domain/projectors";
import type { SignedRecord } from "@/types/records";
import { EmptyState } from "@/components/ui/EmptyState";
import { shortenHash, formatRelativeTime } from "@/utils/format";
import { useT } from "@/hooks/useT";

export interface MyInvestmentsTabProps {
  campaigns: ProjectedCampaign[];
  pledges: Array<SignedRecord<"pledge">>;
  investorDid: string;
}

export function MyInvestmentsTab({
  campaigns,
  pledges,
  investorDid,
}: MyInvestmentsTabProps): React.JSX.Element {
  const { t } = useT();
  const router = useRouter();

  const myPledges = pledges.filter((p) => p.from === investorDid);

  const totalContributed = myPledges
    .filter((p) => p.payload.settlementVerified)
    .reduce((sum, p) => sum + p.payload.amount, 0);

  const activeBackedCount = new Set(
    myPledges.filter((p) => p.payload.settlementVerified).map((p) => p.to),
  ).size;

  return (
    <View className="flex-1 bg-stone-950">
      {/* Banner Stats */}
      <View className="m-4 p-4 rounded-2xl bg-stone-900 border border-stone-800">
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2"><T k="auto.acf8a9bed3">{"Portfolio Overview"}</T></Text>
        <View className="flex-row justify-between">
          <View>
            <Text className="text-xs text-stone-400"><T k="auto.7307fc1335">{"Total Contributed"}</T></Text>
            <Text className="text-xl font-bold text-primary/85">
              ${totalContributed.toLocaleString()}
            </Text>
          </View>
          <View className="items-center">
            <Text className="text-xs text-stone-400"><T k="auto.54ccc238b7">{"Campaigns Backed"}</T></Text>
            <Text className="text-xl font-bold text-white">
              {activeBackedCount}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-xs text-stone-400"><T k="auto.a43d034972">{"Tokens / Equity"}</T></Text>
            <Text className="text-xl font-bold text-emerald-400"><T k="collaboration.active">{"Active"}</T></Text>
          </View>
        </View>
      </View>

      {/* Pledges List */}
      <FlatList
        data={myPledges}
        keyExtractor={(item) => item.txid}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
        renderItem={({ item }) => {
          const campaign = campaigns.find((c) => c.id === item.to);
          const isVerified =
            item.payload.settlementVerified && item.status === "confirmed";
          const isFailed = item.status === "rejected";

          return (
            <TouchableOpacity
              onPress={() => router.push(`/funding/campaign/${item.to}` as any)}
              className="mb-3 p-4 bg-stone-900/80 border border-stone-800 rounded-xl"
              accessibilityRole="button"
            >
              <View className="flex-row justify-between items-start mb-2">
                <View className="flex-1 mr-2">
                  <Text
                    className="text-sm font-bold text-white"
                    numberOfLines={1}
                  >
                    {campaign?.title ?? item.to}
                  </Text>
                  <Text className="text-xs text-stone-400">
                    Ref: {item.payload.txRef} • {formatRelativeTime(item.ts)}
                  </Text>
                </View>
                <View
                  className={`px-2 py-0.5 rounded-full ${
                    isVerified
                      ? "bg-emerald-950/60 border border-emerald-700/50"
                      : isFailed
                        ? "bg-red-950/60 border border-red-700/50"
                        : "bg-amber-950/60 border border-amber-700/50"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      isVerified
                        ? "text-emerald-400"
                        : isFailed
                          ? "text-red-400"
                          : "text-primary/85"
                    }`}
                  >
                    {isVerified ? "Verified" : isFailed ? "Failed" : "Pending"}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center pt-2 border-t border-stone-800/60">
                <Text className="text-xs text-stone-400"><T k="auto.51e8da643a">{"Amount Pledged"}</T></Text>
                <Text className="text-sm font-bold text-primary/85">
                  {item.payload.amount.toLocaleString()} {item.payload.currency}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title={t("funding.noInvestments", "No investments yet")}
            description={t(
              "funding.noInvestmentsDesc",
              "Browse campaigns and support innovative projects.",
            )}
          />
        }
      />
    </View>
  );
}
