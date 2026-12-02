import { T } from '@/components/ui/T';
import React from "react";
import { Text, View } from "react-native";
import type { Project } from "@/types";
import { useIdifState } from "@/hooks/useIdifState";

const stages = [
  "Protection",
  "Collaboration",
  "Validation",
  "Funding",
  "Progress",
] as const;

export function getProjectStage(
  project: Project,
  hasCampaign = false,
  milestoneReached = false,
) {
  if (
    milestoneReached ||
    (project.milestonesReached && project.milestonesReached > 0)
  )
    return 4;
  if (hasCampaign) return 3;
  if (project.validated) return 2;
  if (project.collaborators && project.collaborators.length > 0) return 1;
  return 0;
}

export function ProjectProgress({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) {
  const state = useIdifState();
  const campaign = state.campaigns.find((c) => c.projectId === project.id);
  const milestoneReached = state.milestones.some(
    (m) =>
      m.payload.campaignId === campaign?.id && m.payload.status === "reached",
  );

  const current = getProjectStage(project, Boolean(campaign), milestoneReached);

  return (
    <View className="gap-y-3">
      {!compact && (
        <Text className="text-base font-semibold text-stone-100"><T k="auto.bc6261607e">{"Project progress"}</T></Text>
      )}
      <View className="flex-row items-start">
        {stages.map((stage, index) => (
          <View key={stage} className="flex-1 items-center gap-y-1">
            <View
              className={`h-3 w-3 rounded-full ${index <= current ? "bg-amber-400" : "bg-stone-700"}`}
              accessibilityLabel={`${stage}: ${index <= current ? "complete" : "upcoming"}`}
            />
            {!compact && (
              <Text
                numberOfLines={2}
                className={`px-1 text-center text-[10px] ${
                  index <= current ? "text-primary-300" : "text-stone-500"
                }`}
              >
                {stage}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
