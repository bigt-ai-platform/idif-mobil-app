/**
 * app/matches/index.tsx
 * Full Matches screen (outside (tabs)).
 * Shows project tabs for creators, MatchCards, locked/empty/error states, and privacy footer.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/ui/Header';
import { Button } from '@/components/ui/Button';
import { MatchCard } from '@/components/features/matching/MatchCard';
import { MatchTabs } from '@/components/features/matching/MatchTabs';
import { MatchesSkeleton } from '@/components/features/matching/MatchesSkeleton';
import { MatchesEmpty } from '@/components/features/matching/MatchesEmpty';
import { MatchesLocked } from '@/components/features/matching/MatchesLocked';
import { useMatches } from '@/hooks/useMatches';
import { useAuthStore } from '@/store/authStore';
import { useIdifState } from '@/hooks/useIdifState';
import { useT } from '@/hooks/useT';

export default function MatchesScreen(): React.JSX.Element {
  const { t } = useT();
  const activeDid = useAuthStore((s) => s.activeDid);
  const personaName = useAuthStore((s) => s.personaName);
  const storedRole = useAuthStore((s) => s.user?.role);
  const state = useIdifState();

  const isCreator =
    (storedRole ?? (personaName === 'Ben Iro' ? 'freelancer' : personaName === 'Talia Osei' || personaName === 'Kai Western' ? 'investor' : personaName === 'NimbusWorks GmbH' ? 'supporter' : 'creator')) === 'creator';

  const myOpenProjects = state.projects.filter(
    (p) => p.ownerDid === activeDid && p.visibility !== 'private'
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);

  const { data, totalCount, locked, loading, error, retry } = useMatches({
    projectId: selectedProjectId,
  });

  return (
    <Screen
      padded={false}
      scroll
      header={<Header title={t('matching.matches', 'Matches')} showBack />}
    >
      <View className="flex-1 pb-16">
        {/* Creator: Project selection tabs if more than 1 project */}
        {isCreator && myOpenProjects.length > 1 && !locked && (
          <MatchTabs
            projects={myOpenProjects.map((p) => ({ id: p.id, title: p.title }))}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
          />
        )}

        <View className="px-4 pt-3">
          {/* Loading state */}
          {loading && <MatchesSkeleton rows={4} />}

          {/* Error state */}
          {!loading && error && (
            <View className="py-12 px-6 items-center">
              <Text className="text-sm text-text text-center mb-2">
                {t('common.error', 'Something went wrong')}
              </Text>
              <Text className="text-xs text-muted text-center mb-6">
                {t(error, 'Matching service unavailable. Please retry.')}
              </Text>
              <Button label={t('common.retry', 'Retry')} onPress={retry} variant="outline" />
            </View>
          )}

          {/* Locked state for free users */}
          {!loading && !error && locked && (
            <View className="pt-2">
              <MatchesLocked count={totalCount} />
            </View>
          )}

          {/* Empty state */}
          {!loading && !error && !locked && data.length === 0 && (
            <MatchesEmpty noOpenProject={isCreator && myOpenProjects.length === 0} />
          )}

          {/* Matches list */}
          {!loading && !error && !locked && data.length > 0 && (
            <View>
              {data.map((item) => (
                <MatchCard key={item.kind === 'person' ? item.did : item.id} item={item} />
              ))}

              {/* Privacy Footer */}
              <View className="py-8 px-2">
                <Text className="text-[11px] text-muted text-center leading-4">
                  {t(
                    'matching.footerDisclaimer',
                    "Recommendations are based on profiles and activity on IDIF. They don't change who can see your data."
                  )}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}
