import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { CampaignCard } from "@/components/ui/CampaignCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/hooks/useT";

export default function ProjectFundingScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const project = state.projects.find((p) => p.id === id);
  const campaign = state.campaigns.find((c) => c.projectId === id);
  const isOwner = project?.ownerDid === activeDid;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
    >
      {campaign ? (
        <View>
          <Text className="text-sm font-semibold text-stone-300 mb-3"><T k="auto.2461fc3bbf">{"Project Campaign"}</T></Text>
          <CampaignCard
            campaign={campaign}
            onPress={() =>
              router.push(`/funding/campaign/${campaign.id}` as any)
            }
          />
        </View>
      ) : (
        <View className="items-center py-8">
          <EmptyState
            title="No Campaign Yet"
            description="This project does not have an active funding campaign on the ledger."
          />
          {isOwner && (
            <TouchableOpacity
              onPress={() => router.push("/funding/create" as any)}
              className="mt-5 bg-amber-500 px-6 py-3.5 rounded-xl min-h-[48px] items-center justify-center"
            >
              <Text className="text-stone-950 font-bold text-sm">
                + {t("funding.startCampaign", "Start a campaign")}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}
