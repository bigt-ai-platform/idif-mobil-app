import React from "react";
import { View, Text } from "react-native";
import type { CampaignModel } from "@/types/records";
import { useT } from "@/hooks/useT";

export interface ModelTagProps {
  model: CampaignModel | string;
  size?: "sm" | "md";
}

const MODEL_CONFIG: Record<
  string,
  { bg: string; text: string; border: string; labelKey: string }
> = {
  free: {
    bg: "bg-emerald-950/40",
    text: "text-emerald-400",
    border: "border-emerald-700/50",
    labelKey: "funding.model.free",
  },
  reward: {
    bg: "bg-amber-950/40",
    text: "text-amber-400",
    border: "border-amber-700/50",
    labelKey: "funding.model.reward",
  },
  "public-equity": {
    bg: "bg-blue-950/40",
    text: "text-blue-400",
    border: "border-blue-700/50",
    labelKey: "funding.model.publicEquity",
  },
  "private-equity": {
    bg: "bg-purple-950/40",
    text: "text-purple-400",
    border: "border-purple-700/50",
    labelKey: "funding.model.privateEquity",
  },
};

export function ModelTag({
  model,
  size = "sm",
}: ModelTagProps): React.JSX.Element {
  const { t } = useT();
  const config = MODEL_CONFIG[model] ?? {
    bg: "bg-neutral-800",
    text: "text-neutral-300",
    border: "border-neutral-700",
    labelKey: model,
  };

  const label = t(config.labelKey, model);
  const pad = size === "sm" ? "px-2 py-0.5" : "px-2.5 py-1";
  const font = size === "sm" ? "text-xs font-medium" : "text-sm font-semibold";

  return (
    <View
      className={`rounded-full border ${config.bg} ${config.border} ${pad} self-start`}
    >
      <Text className={`${config.text} ${font}`}>{label}</Text>
    </View>
  );
}
