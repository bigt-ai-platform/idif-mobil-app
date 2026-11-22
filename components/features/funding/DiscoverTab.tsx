import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import type { ProjectedCampaign } from "@/domain/projectors";
import { CampaignCard } from "@/components/ui/CampaignCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/hooks/useT";
import { EQUITY_CAMPAIGNS_ENABLED } from "@/constants/config";

export type ModelFilter = "all" | "free" | "reward" | "equity";
export type SortOption = "most-funded" | "ending-soon" | "newest" | "goal-low";

export interface DiscoverTabProps {
  campaigns: ProjectedCampaign[];
}

export function DiscoverTab({
  campaigns,
}: DiscoverTabProps): React.JSX.Element {
  const { t } = useT();
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [modelFilter, setModelFilter] = useState<ModelFilter>("all");
  const [showEnded, setShowEnded] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("most-funded");

  const filtered = useMemo(() => {
    return campaigns
      .filter((c) => {
        if (!EQUITY_CAMPAIGNS_ENABLED && (c.model === "public-equity" || c.model === "private-equity")) {
          return false;
        }
        if (!showEnded && (c.status === "closed" || c.isExpired)) return false;
        if (modelFilter === "free" && c.model !== "free") return false;
        if (modelFilter === "reward" && c.model !== "reward") return false;
        if (
          modelFilter === "equity" &&
          c.model !== "public-equity" &&
          c.model !== "private-equity"
        )
          return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            c.title.toLowerCase().includes(q) ||
            c.projectId.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "most-funded")
          return b.progressPercent - a.progressPercent;
        if (sortBy === "ending-soon") return a.daysLeft - b.daysLeft;
        if (sortBy === "goal-low") return a.goal - b.goal;
        return 0;
      });
  }, [campaigns, modelFilter, showEnded, search, sortBy]);

  const modelChips: Array<{ id: ModelFilter; label: string }> = [
    { id: "all", label: t("funding.all", "All") },
    { id: "free", label: t("funding.model.free", "Free support") },
    { id: "reward", label: t("funding.model.reward", "Reward") },
    ...(EQUITY_CAMPAIGNS_ENABLED ? [{ id: "equity" as const, label: "Equity" }] : []),
  ];

  return (
    <View className="flex-1 bg-stone-950">
      {/* Search Input */}
      <View className="px-4 pt-3 pb-2">
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t(
            "funding.searchPlaceholder",
            "Search by title or project...",
          )}
          placeholderTextColor="#78716C"
          className="bg-stone-900 border border-stone-800 text-white rounded-xl px-4 py-2.5 text-sm"
          accessibilityLabel="Search campaigns"
        />
      </View>

      {/* Model Filter Chips & Show Ended Switch */}
      <View className="px-4 py-2 flex-row items-center justify-between">
        <View className="flex-row gap-2 flex-wrap flex-1 mr-2">
          {modelChips.map((chip) => {
            const active = modelFilter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                onPress={() => setModelFilter(chip.id)}
                className={`px-3 py-1.5 rounded-full border min-h-[36px] items-center justify-center ${
                  active
                    ? "bg-amber-500/20 border-amber-500"
                    : "bg-stone-900 border-stone-800"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${active ? "text-primary/90" : "text-stone-300"}`}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View className="flex-row items-center gap-1.5">
          <Text className="text-xs text-stone-400">
            {t("funding.showEnded", "Show ended")}
          </Text>
          <Switch
            value={showEnded}
            onValueChange={setShowEnded}
            trackColor={{ false: "#292524", true: "#E0A01B" }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <CampaignCard
            campaign={item}
            onPress={() => router.push(`/funding/campaign/${item.id}` as any)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title={t("funding.noCampaigns", "No campaigns found")}
            description={t(
              "funding.noCampaignsDesc",
              "Try adjusting your filters or search terms.",
            )}
          />
        }
      />
    </View>
  );
}
