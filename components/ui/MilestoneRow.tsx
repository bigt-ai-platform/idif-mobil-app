import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import type { MilestoneStatus } from "@/types/records";
import { useT } from "@/hooks/useT";

export interface MilestoneRowProps {
  index: number;
  title: string;
  amount: number;
  currency?: string;
  status: MilestoneStatus;
  evidenceCid?: string;
  onPressEvidence?: (cid: string) => void;
}

const STATUS_STYLES: Record<
  MilestoneStatus,
  { bg: string; text: string; labelKey: string }
> = {
  open: {
    bg: "bg-stone-800",
    text: "text-stone-300",
    labelKey: "funding.milestone.open",
  },
  reached: {
    bg: "bg-amber-950/60",
    text: "text-primary/90",
    labelKey: "funding.milestone.reached",
  },
  approved: {
    bg: "bg-blue-950/60",
    text: "text-blue-400",
    labelKey: "funding.milestone.approved",
  },
  released: {
    bg: "bg-emerald-950/60",
    text: "text-emerald-400",
    labelKey: "funding.milestone.released",
  },
  refunded: {
    bg: "bg-red-950/60",
    text: "text-red-400",
    labelKey: "funding.milestone.refunded",
  },
};

export function MilestoneRow({
  index,
  title,
  amount,
  currency = "BIG",
  status,
  evidenceCid,
  onPressEvidence,
}: MilestoneRowProps): React.JSX.Element {
  const { t } = useT();
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.open;

  return (
    <View className="py-3 border-b border-stone-800/80">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1 mr-2">
          <View className="w-6 h-6 rounded-full bg-stone-800 items-center justify-center">
            <Text className="text-xs font-bold text-stone-400">
              {index + 1}
            </Text>
          </View>
          <Text
            className="text-sm font-semibold text-white flex-1"
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-semibold text-primary/90">
            {amount.toLocaleString()} {currency}
          </Text>
          <View className={`px-2 py-0.5 rounded-full ${cfg.bg}`}>
            <Text className={`text-xs font-medium ${cfg.text}`}>
              {t(cfg.labelKey, status)}
            </Text>
          </View>
        </View>
      </View>

      {status === "reached" && evidenceCid && (
        <TouchableOpacity
          onPress={() => onPressEvidence?.(evidenceCid)}
          className="mt-2 ml-8 flex-row items-center min-h-[32px]"
          accessibilityRole="button"
          accessibilityLabel="View milestone evidence"
        >
          <Text className="text-xs text-primary/90 underline">
            {t(
              "funding.milestone.viewEvidence",
              "View Evidence (CID: {{cid}})",
              {
                cid: `${evidenceCid.slice(0, 8)}...`,
              },
            )}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
