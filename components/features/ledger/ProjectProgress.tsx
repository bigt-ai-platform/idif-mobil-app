import { T } from '@/components/ui/T';
import React from 'react';
import { Text, View } from 'react-native';
import type { ProjectedState } from '@/domain/projectors';
const steps = ['Protection', 'Collaboration', 'Validation', 'Funding', 'Progress'] as const;
export function ProjectProgress({ state, projectId, compact = false }: { state: ProjectedState; projectId?: string; compact?: boolean }) {
  const project = state.projects.find((p) => p.id === projectId) ?? state.projects[0];
  if (!project) return null;
  const complete = [Boolean(project.ipId), state.members.some((m) => m.groupId === project.groupId), project.validated, state.campaigns.some((c) => c.projectId === project.id), state.milestones.some((m) => m.to === state.campaigns.find((c) => c.projectId === project.id)?.id && m.payload.status === 'reached')];
  return <View className="rounded-xl border border-border bg-surface p-4"><Text className="font-semibold text-text"><T k="auto.bc6261607e">{"Project progress"}</T></Text><View className="mt-3 flex-row flex-wrap gap-2">{steps.map((label, i) => <View key={label} className="flex-row items-center gap-1 rounded-full bg-background px-2.5 py-1"><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: complete[i] ? '#61DE97' : '#9D8F7A' }} /><Text className="text-xs text-muted">{compact ? `${i + 1}. ` : ''}{label}</Text></View>)}</View></View>;
}
