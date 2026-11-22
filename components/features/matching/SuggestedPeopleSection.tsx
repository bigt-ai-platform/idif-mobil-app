/**
 * components/features/matching/SuggestedPeopleSection.tsx
 * "Suggested people" section on the project Team tab for Owners & Maintainers.
 */

import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useMatches } from '@/hooks/useMatches';
import { Avatar } from '@/components/ui/Avatar';
import { RoleBadge } from '@/components/ui/RoleBadge';
import { ScorePill } from './ScorePill';
import { MatchesSkeleton } from './MatchesSkeleton';
import { useT } from '@/hooks/useT';

interface SuggestedPeopleSectionProps {
  projectId: string;
}

export function SuggestedPeopleSection({
  projectId,
}: SuggestedPeopleSectionProps): React.JSX.Element | null {
  const router = useRouter();
  const { t } = useT();
  const { data, loading, locked } = useMatches({
    kind: 'creator',
    projectId,
  });

  if (loading) {
    return (
      <View className="mt-4 gap-y-2">
        <Text className="text-[13px] font-medium text-muted uppercase tracking-wider">
          {t('matching.suggestedPeople', 'Suggested people')}
        </Text>
        <MatchesSkeleton rows={2} />
      </View>
    );
  }

  // Filter to person matches
  const people = data.filter((item) => item.kind === 'person').slice(0, 3);
  if (locked || people.length === 0) return null;

  return (
    <View className="mt-4 gap-y-2">
      <View className="flex-row items-center justify-between">
        <Text className="text-[13px] font-medium text-muted uppercase tracking-wider">
          {t('matching.suggestedPeople', 'Suggested people')}
        </Text>
        <Pressable
          onPress={() => router.push('/matches' as any)}
          accessibilityRole="button"
          accessibilityLabel={t('matching.seeAll', 'See all matches')}
        >
          <Text className="text-xs text-primary font-medium">
            {t('matching.seeAll', 'See all')}
          </Text>
        </Pressable>
      </View>

      <View className="divide-y divide-border/20">
        {people.map((person) => {
          if (person.kind !== 'person') return null;
          return (
            <View
              key={person.did}
              className="flex-row items-center justify-between py-2.5"
            >
              <View className="flex-row items-center flex-1 mr-3">
                <Avatar name={person.name} size="sm" />
                <View className="ml-3 flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                      {person.name}
                    </Text>
                    <RoleBadge role={person.role} size="sm" />
                  </View>
                  <Text className="text-xs text-muted mt-0.5" numberOfLines={1}>
                    {person.skills.join(' · ')}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <ScorePill score={person.score} />
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/invite',
                      params: {
                        projectId,
                        returnTo: `/(tabs)/projects/${projectId}`,
                        prefillDid: person.did,
                      },
                    } as any)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={t('matching.invite', 'Invite')}
                  className="px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/40"
                >
                  <Text className="text-xs font-semibold text-primary">
                    {t('matching.invite', 'Invite')}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
