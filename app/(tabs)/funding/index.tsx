import React, { useEffect, useState, useMemo } from "react";
import { View } from "react-native";
import { Screen } from "@/components/ui";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { campaignService } from "@/services/campaignService";
import {
  FundingHeader,
  type FundingTab,
} from "@/components/features/funding/FundingHeader";
import { DiscoverTab } from "@/components/features/funding/DiscoverTab";
import { MyCampaignsTab } from "@/components/features/funding/MyCampaignsTab";
import { MyInvestmentsTab } from "@/components/features/funding/MyInvestmentsTab";
import { FundingHeaderBl } from "@/components/features/funding/FundingHeaderBl";
import { isBackendLive } from "@/services/backend/config";
import { syncBackendState } from "@/services/backend/sync";

export default function FundingScreen(): React.JSX.Element {
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const creatorCampaigns = useMemo(
    () => state.campaigns.filter((c) => c.creatorDid === activeDid),
    [state.campaigns, activeDid],
  );

  const myPledges = useMemo(
    () => state.pledges.filter((p) => p.from === activeDid),
    [state.pledges, activeDid],
  );

  // Default tab selection rule: creator personas land on 'My campaigns' if they have one, backer personas on 'Discover'
  const initialTab: FundingTab = useMemo(() => {
    if (creatorCampaigns.length > 0) return "my-campaigns";
    return "discover";
  }, [creatorCampaigns.length]);

  const [activeTab, setActiveTab] = useState<FundingTab>(initialTab);

  // Deadline closing check on mount and interval
  useEffect(() => {
    if (isBackendLive) void syncBackendState(activeDid).catch((error) => console.warn('backend sync failed', error));
    void campaignService.closeExpired();
    const interval = setInterval(() => {
      void campaignService.closeExpired();
    }, 60000);
    return () => clearInterval(interval);
  }, [activeDid]);

  return (
    <Screen padded={false} className="flex-1 bg-stone-950">
      <FundingHeaderBl />
      <FundingHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        campaignsCount={creatorCampaigns.length}
        investmentsCount={myPledges.length}
      />

      <View className="flex-1">
        {activeTab === "discover" && (
          <DiscoverTab campaigns={state.campaigns} />
        )}
        {activeTab === "my-campaigns" && (
          <MyCampaignsTab campaigns={state.campaigns} creatorDid={activeDid} />
        )}
        {activeTab === "my-investments" && (
          <MyInvestmentsTab
            campaigns={state.campaigns}
            pledges={state.pledges}
            investorDid={activeDid}
          />
        )}
      </View>
    </Screen>
  );
}
