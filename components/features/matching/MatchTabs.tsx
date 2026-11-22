/**
 * components/features/matching/MatchTabs.tsx
 * Horizontal text tabs for switching between open projects on the Matches screen.
 */

import React from 'react';
import { ScrollView, Text, Pressable } from 'react-native';
import { useT } from '@/hooks/useT';

interface ProjectTabItem {
  id: string;
  title: string;
}

interface MatchTabsProps {
  projects: ProjectTabItem[];
  selectedProjectId?: string;
  onSelectProject: (projectId?: string) => void;
}

export function MatchTabs({
  projects,
  selectedProjectId,
  onSelectProject,
}: MatchTabsProps): React.JSX.Element | null {
  const { t } = useT();

  if (projects.length <= 1) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="flex-row border-b border-border/40 py-2.5 px-4 bg-background"
      contentContainerStyle={{ alignItems: 'center', gap: 16 }}
    >
      <Pressable
        onPress={() => onSelectProject(undefined)}
        accessibilityRole="button"
        accessibilityLabel={t('matching.allProjects', 'All projects')}
        className="py-1"
      >
        <Text
          className={`text-sm font-medium ${
            !selectedProjectId
              ? 'text-primary font-semibold border-b-2 border-primary pb-0.5'
              : 'text-muted'
          }`}
        >
          {t('matching.allProjects', 'All projects')}
        </Text>
      </Pressable>

      {projects.map((proj) => {
        const isSelected = selectedProjectId === proj.id;
        return (
          <Pressable
            key={proj.id}
            onPress={() => onSelectProject(proj.id)}
            accessibilityRole="button"
            accessibilityLabel={proj.title}
            className="py-1"
          >
            <Text
              numberOfLines={1}
              className={`text-sm font-medium max-w-[200px] ${
                isSelected
                  ? 'text-primary font-semibold border-b-2 border-primary pb-0.5'
                  : 'text-muted'
              }`}
            >
              {proj.title}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
