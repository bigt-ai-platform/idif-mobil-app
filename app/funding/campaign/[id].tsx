import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { Alert, ActivityIndicator, View, Text, ScrollView, TouchableOpacity, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import {
  Screen,
  ModelTag,
  FundingProgress,
  CountdownText,
  Avatar,
  CopyRow,
} from "@/components/ui";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { campaignService } from "@/services/campaignService";
import { signAndIssueEquity } from "@/services/equityClient";
import { syncBackendState } from "@/services/backend/sync";
import { CampaignDetailSections } from "@/components/features/funding/CampaignDetailSections";
import { PostUpdateSheet } from "@/components/features/funding/PostUpdateSheet";
import { SubmitMilestoneSheet } from "@/components/features/funding/SubmitMilestoneSheet";
import { EvidenceModal } from "@/components/features/funding/EvidenceModal";
import { shortenHash } from "@/utils/format";
import { useT } from "@/hooks/useT";
import { EQUITY_CAMPAIGNS_ENABLED, PUBLIC_APP_URL } from "@/constants/config";
import { useLedgerStore } from "@/store/ledgerStore";

export default function CampaignDetailScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useT();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const syncState = useLedgerStore((s) => s.syncState);

  const [checking, setChecking] = useState(false);
  const [equityBusy, setEquityBusy] = useState(false);
  const [showPostUpdate, setShowPostUpdate] = useState(false);
  const [showSubmitMilestone, setShowSubmitMilestone] = useState(false);
  const [activeEvidenceCid, setActiveEvidenceCid] = useState<string | null>(
    null,
  );

  const campaign = state.campaigns.find((c) => c.id === id);
  const isCreator = campaign?.creatorDid === activeDid;
  const project = state.projects.find((p) => p.id === campaign?.projectId);

  const milestones = state.milestones.filter(
    (m) => m.payload.campaignId === id,
  );
  const updates = state.campaignUpdates.filter(
    (u) => u.payload.campaignId === id,
  );
  const pledges = state.pledges.filter((p) => p.to === id);

  const pendingUserPledge = pledges.find(
    (p) =>
      p.from === activeDid &&
      (p.status === "pending" || !p.payload.settlementVerified),
  );

  const handleRetryEquity = async () => {
    if (!campaign || equityBusy) return;
    setEquityBusy(true);
    try {
      await signAndIssueEquity({
        campaignId: campaign.id,
        title: campaign.title,
        model: campaign.model as 'public-equity' | 'private-equity',
        goal: campaign.goal,
        termsCid: campaign.termsCid,
        ownerDid: activeDid,
      });
      await syncBackendState(activeDid).catch((error) => console.warn('backend sync failed', error));
      Alert.alert(
        'Equity issuance',
        'Issuance submitted. Funding opens once the order chain approves it.',
      );
    } catch (error) {
      Alert.alert(
        'Equity issuance',
        error instanceof Error ? error.message : 'Could not submit the issuance.',
      );
    } finally {
      setEquityBusy(false);
    }
  };

  if (!campaign && syncState === "syncing") {
    return (
      <Screen padded className="justify-center items-center bg-stone-950">
        <ActivityIndicator color="#FFBB39" />
        <Text className="text-xs text-stone-400 mt-3"><T k="auto.88fe1904c6">{"Syncing campaign…"}</T></Text>
      </Screen>
    );
  }

  if (!campaign) {
    return (
      <Screen padded className="justify-center items-center bg-stone-950">
        <Text className="text-lg font-bold text-white mb-2"><T k="auto.d508862095">{"Campaign Not Found"}</T></Text>
        <Text className="text-xs text-stone-400 mb-6 text-center"><T k="auto.191c2cb715">{"The requested campaign ID could not be located on the ledger."}</T></Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-amber-500 px-6 py-3 rounded-xl min-h-[44px]"
        >
          <Text className="text-stone-950 font-bold text-sm"><T k="auto.7db318658b">{"Back to Discovery"}</T></Text>
        </TouchableOpacity>
      </Screen>
    );
  }

  if (
    !EQUITY_CAMPAIGNS_ENABLED &&
    (campaign.model === "public-equity" || campaign.model === "private-equity")
  ) {
    return (
      <Screen padded className="justify-center items-center bg-stone-950">
        <Text className="text-lg font-bold text-white mb-2"><T k="auto.2d86dcf403">{"Campaign unavailable"}</T></Text>
        <Text className="text-xs text-stone-400 mb-6 text-center"><T k="auto.5358b6ca84">{"Equity campaigns are not available in this release."}</T></Text>
        <TouchableOpacity
          onPress={() => router.replace("/(tabs)/funding" as never)}
          className="bg-amber-500 px-6 py-3 rounded-xl min-h-[44px]"
        >
          <Text className="text-stone-950 font-bold text-sm"><T k="auto.7db318658b">{"Back to Discovery"}</T></Text>
        </TouchableOpacity>
      </Screen>
    );
  }

  const handleCheckAgain = async () => {
    if (!pendingUserPledge) return;
    setChecking(true);
    await campaignService.verifyAndConfirmPledge(pendingUserPledge.txid, {
      txRef: pendingUserPledge.payload.txRef ?? '',
      toAddress: campaign.receiveAddress || campaign.creatorDid,
      token: pendingUserPledge.payload.currency,
      amount: pendingUserPledge.payload.amount,
      memo: `IDIF pledge for ${campaign.title}`,
    });
    setChecking(false);
  };

  const handleShare = async () => {
    await Clipboard.setStringAsync(`${PUBLIC_APP_URL}/c/${encodeURIComponent(campaign.id)}`);
  };

  const isClosed = campaign.status === "closed" || campaign.isExpired;

  return (
    <Screen padded={false} className="flex-1 bg-stone-950">
      {/* Pinned Top Bar */}
      <View className="px-4 py-3 bg-stone-950/90 border-b border-stone-800 flex-row justify-between items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          className="min-h-[44px] justify-center px-2"
        >
          <Text className="text-primary/90 font-semibold text-sm">
            ← {t("common.back", "Back")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleShare}
          className="min-h-[44px] justify-center px-2"
        >
          <Text className="text-stone-300 font-medium text-sm"><T k="auto.ef050958a0">{"Share Link"}</T></Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {/* Hero image / banner */}
        {campaign.coverUrl ? (
          <Image
            source={{ uri: campaign.coverUrl }}
            className="w-full h-44 rounded-2xl mb-4 bg-stone-800"
            resizeMode="cover"
          />
        ) : (
          <View className="w-full h-28 rounded-2xl mb-4 bg-stone-900 border border-stone-800 items-center justify-center">
            <Text className="text-stone-500 font-bold">{campaign.title}</Text>
          </View>
        )}

        <View className="flex-row items-center justify-between mb-2">
          <ModelTag model={campaign.model} size="md" />
          <CountdownText
            deadline={campaign.deadline}
            status={campaign.status}
            closedReason={campaign.closedReason}
          />
        </View>

        <Text className="text-xl font-bold text-white mb-2">
          {campaign.title}
        </Text>

        {/* Creator & Project Row */}
        <View className="flex-row items-center justify-between py-2 border-b border-stone-800 mb-3">
          <View className="flex-row items-center gap-2">
            <Avatar name={campaign.creatorDid.slice(-4)} />
            <Text className="text-xs text-stone-300">
              by {shortenHash(campaign.creatorDid, 6)}
            </Text>
          </View>
          {project && (
            <TouchableOpacity
              onPress={() => router.push(`/projects/${project.id}` as any)}
            >
              <Text className="text-xs font-semibold text-primary/90">
                Part of {project.title.slice(0, 16)} →
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Stat Panel */}
        <View className="bg-stone-900 border border-stone-800 rounded-2xl p-4 mb-3">
          <View className="flex-row justify-between mb-2">
            <View>
              <Text className="text-xs text-stone-400"><T k="auto.750709ac18">{"Verified Raised"}</T></Text>
              <Text className="text-2xl font-bold text-primary/90">
                ${campaign.raised.toLocaleString()}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs text-stone-400"><T k="auto.9fe00acebc">{"Goal"}</T></Text>
              <Text className="text-lg font-bold text-white">
                ${campaign.goal.toLocaleString()} {campaign.currency}
              </Text>
            </View>
          </View>

          <FundingProgress
            progressPercent={campaign.progressPercent}
            height={8}
          />

          <View className="flex-row justify-between mt-3 pt-2 border-t border-stone-800">
            <Text className="text-xs text-stone-400">
              Backers:{" "}
              <Text className="font-bold text-white">
                {campaign.backersCount}
              </Text>
            </Text>
            <Text className="text-xs text-stone-400">
              Funded:{" "}
              <Text className="font-bold text-primary/90">
                {Math.round(campaign.progressPercent)}%
              </Text>
            </Text>
          </View>
        </View>

        {/* Pending Pledge Banner */}
        {pendingUserPledge && (
          <View className="mb-4 bg-amber-950/40 border border-amber-600/50 rounded-xl p-3 flex-row justify-between items-center">
            <View className="flex-1 mr-3">
              <Text className="text-xs text-primary-300 font-medium">
                {t(
                  "funding.pendingAlert",
                  `Your pledge of ${pendingUserPledge.payload.amount} ${pendingUserPledge.payload.currency} is pending settlement.`,
                  {
                    amount: `${pendingUserPledge.payload.amount} ${pendingUserPledge.payload.currency}`,
                  },
                )}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleCheckAgain}
              disabled={checking}
              className="bg-amber-500 px-3 py-1.5 rounded-lg min-h-[36px] justify-center"
            >
              <Text className="text-xs font-bold text-stone-950">
                {checking ? "..." : t("funding.checkAgain", "Check again")}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Equity Risk Warning */}
        {(campaign.model === "public-equity" ||
          campaign.model === "private-equity") && (
          <View className="mb-3 bg-red-950/30 border border-red-800/40 rounded-xl p-3">
            <Text className="text-xs font-semibold text-red-400 mb-0.5">
              {t(
                "funding.equityRiskWarning",
                "Not financial advice; capital at risk.",
              )}
            </Text>
            {campaign.tokenId && (
              <Text className="text-[11px] font-mono text-stone-400">
                Security Token ID: {campaign.tokenId}
              </Text>
            )}
            <Text className="text-[11px] text-stone-400 mt-1">
              {campaign.tokenApproved
                ? 'Order-chain issuance approved'
                : 'Awaiting order-chain approval; funding is closed'}
            </Text>
            {isCreator && !campaign.tokenApproved && (
              <TouchableOpacity
                onPress={() => void handleRetryEquity()}
                disabled={equityBusy}
                className="mt-2 self-start bg-amber-500 px-3 py-1.5 rounded-lg"
              >
                <Text className="text-xs font-bold text-stone-950">
                  {equityBusy ? 'Submitting…' : 'Retry equity issuance'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <CopyRow
          label="Destination Address"
          value={campaign.receiveAddress || campaign.creatorDid}
          truncateLength={8}
        />

        {/* Sections: About, Milestones, Updates, Supporters */}
        <CampaignDetailSections
          story={campaign.story}
          termsCid={campaign.termsCid}
          milestones={milestones}
          updates={updates}
          pledges={pledges}
          viewerDid={activeDid}
          onViewEvidence={setActiveEvidenceCid}
        />
      </ScrollView>

      {/* Pinned Bottom Action Bar */}
      <View className="absolute bottom-0 left-0 right-0 p-4 bg-stone-950/95 border-t border-stone-800">
        {isClosed ? (
          <View className="w-full bg-stone-800 rounded-xl py-3.5 items-center justify-center min-h-[48px]">
            <Text className="text-sm font-semibold text-stone-400">
              {t("funding.campaignEnded", "Campaign ended")}
            </Text>
          </View>
        ) : isCreator ? (
          <View className="flex-row gap-3">
            <TouchableOpacity
              onPress={() => setShowPostUpdate(true)}
              className="flex-1 bg-stone-900 border border-stone-700 rounded-xl py-3.5 items-center justify-center min-h-[48px]"
            >
              <Text className="text-xs font-bold text-white">
                {t("funding.postUpdate", "Post update")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowSubmitMilestone(true)}
              className="flex-1 bg-amber-500 rounded-xl py-3.5 items-center justify-center min-h-[48px]"
            >
              <Text className="text-xs font-bold text-stone-950">
                {t("funding.submitMilestone", "Submit milestone")}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() =>
              router.push(`/funding/support/${campaign.id}` as any)
            }
            className="w-full bg-amber-500 rounded-xl py-3.5 items-center justify-center min-h-[48px] shadow-lg"
          >
            <Text className="text-base font-bold text-stone-950">
              {t("funding.supportProject", "Support this project")}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <PostUpdateSheet
        campaignId={campaign.id}
        visible={showPostUpdate}
        onClose={() => setShowPostUpdate(false)}
      />
      <SubmitMilestoneSheet
        campaignId={campaign.id}
        milestones={milestones}
        visible={showSubmitMilestone}
        onClose={() => setShowSubmitMilestone(false)}
      />
      <EvidenceModal
        cid={activeEvidenceCid}
        onClose={() => setActiveEvidenceCid(null)}
      />
    </Screen>
  );
}
