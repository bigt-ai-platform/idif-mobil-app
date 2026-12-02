import { T } from '@/components/ui/T';
import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import type { SignedRecord } from "@/types/records";
import { MilestoneRow } from "@/components/ui/MilestoneRow";
import { SupporterRow } from "@/components/ui/SupporterRow";
import { formatRelativeTime } from "@/utils/format";
import { useT } from "@/hooks/useT";

export interface CampaignDetailSectionsProps {
  story?: string;
  termsCid?: string;
  milestones: Array<SignedRecord<"campaign-milestone">>;
  updates: Array<SignedRecord<"campaign-update">>;
  pledges: Array<SignedRecord<"pledge">>;
  viewerDid?: string;
  onViewEvidence?: (cid: string) => void;
}

export function CampaignDetailSections({
  story,
  termsCid,
  milestones,
  updates,
  pledges,
  viewerDid,
  onViewEvidence,
}: CampaignDetailSectionsProps): React.JSX.Element {
  const { t } = useT();
  const [activeTab, setActiveTab] = useState<
    "about" | "milestones" | "updates" | "supporters"
  >("about");
  const [supporterLimit, setSupporterLimit] = useState(20);

  const tabs: Array<{
    id: "about" | "milestones" | "updates" | "supporters";
    label: string;
  }> = [
    { id: "about", label: "About" },
    { id: "milestones", label: `Milestones (${milestones.length})` },
    { id: "updates", label: `Updates (${updates.length})` },
    { id: "supporters", label: `Backers (${pledges.length})` },
  ];

  return (
    <View className="mt-4">
      <View className="flex-row border-b border-stone-800 mb-4">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              className={`pb-2.5 mr-4 border-b-2 min-h-[44px] justify-center ${
                isSelected ? "border-amber-500" : "border-transparent"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${isSelected ? "text-primary/90" : "text-stone-400"}`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {activeTab === "about" && (
        <View className="px-1">
          <Text className="text-sm text-stone-200 leading-relaxed mb-4">
            {story || "No extended pitch provided."}
          </Text>
          {termsCid && (
            <Text className="text-xs text-stone-500">
              Immutable Terms CID: {termsCid}
            </Text>
          )}
        </View>
      )}

      {activeTab === "milestones" && (
        <View>
          {milestones.length === 0 ? (
            <Text className="text-xs text-stone-500 py-4"><T k="auto.fee16449ba">{"No milestones registered yet."}</T></Text>
          ) : (
            milestones.map((m) => (
              <MilestoneRow
                key={m.payload.index}
                index={m.payload.index}
                title={m.payload.title}
                amount={m.payload.amount}
                status={m.payload.status}
                evidenceCid={m.payload.evidenceCid}
                onPressEvidence={onViewEvidence}
              />
            ))
          )}
        </View>
      )}

      {activeTab === "updates" && (
        <View>
          {updates.length === 0 ? (
            <Text className="text-xs text-stone-500 py-4"><T k="auto.caa83a245d">{"No updates posted yet."}</T></Text>
          ) : (
            updates.map((u) => (
              <View key={u.txid} className="py-3 border-b border-stone-800/70">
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

      {activeTab === "supporters" && (
        <View>
          {pledges.length === 0 ? (
            <Text className="text-xs text-stone-500 py-4"><T k="auto.add4fcc5ab">{"Be the first supporter of this project!"}</T></Text>
          ) : (
            <>
              {pledges.slice(0, supporterLimit).map((p) => (
                <SupporterRow
                  key={p.txid}
                  did={p.from}
                  amount={p.payload.amount}
                  currency={p.payload.currency}
                  timestamp={p.ts}
                  isAnon={p.payload.anon}
                  viewerDid={viewerDid}
                  settlementVerified={p.payload.settlementVerified}
                />
              ))}
              {pledges.length > supporterLimit && (
                <TouchableOpacity
                  onPress={() => setSupporterLimit((v) => v + 20)}
                  className="py-3 items-center justify-center min-h-[44px]"
                >
                  <Text className="text-xs font-semibold text-primary/90"><T k="feed.showMore">{"Show more"}</T></Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
}
