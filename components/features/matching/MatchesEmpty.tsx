/**
 * components/features/matching/MatchesEmpty.tsx
 * Empty state for matches — varies by role.
 */

import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useT } from '@/hooks/useT';

interface MatchesEmptyProps {
  /** Creator with no open projects */
  noOpenProject?: boolean;
}

export function MatchesEmpty({ noOpenProject = false }: MatchesEmptyProps) {
  const { t } = useT();
  const router = useRouter();

  return (
    <View className="items-center justify-center py-16 px-8">
      <View className="w-14 h-14 rounded-full bg-surface border border-border items-center justify-center mb-4">
        <Users size={26} color="#9D8F7A" />
      </View>

      <Text className="text-sm font-semibold text-text text-center mb-2">
        {noOpenProject
          ? t('matching.emptyNoProjectTitle', 'No open projects')
          : t('matching.emptyTitle', 'No matches yet')}
      </Text>

      <Text className="text-xs text-muted text-center mb-6">
        {noOpenProject
          ? t(
              'matching.emptyNoProjectDesc',
              'Open a project for collaborators to get matches.'
            )
          : t(
              'matching.emptyDesc',
              'Add skills and interests to your profile to improve recommendations.'
            )}
      </Text>

      <Pressable
        onPress={() =>
          noOpenProject
            ? router.push('/(tabs)/projects' as any)
            : router.push('/(tabs)/profile' as any)
        }
        className="px-5 py-2.5 rounded-xl bg-amber-400 active:bg-amber-600"
        accessibilityRole="button"
        accessibilityLabel={
          noOpenProject
            ? t('matching.goToProjects', 'Go to projects')
            : t('matching.editProfile', 'Edit profile')
        }
      >
        <Text className="text-xs font-bold text-background">
          {noOpenProject
            ? t('matching.goToProjects', 'Go to projects')
            : t('matching.editProfile', 'Edit profile')}
        </Text>
      </Pressable>
    </View>
  );
}
