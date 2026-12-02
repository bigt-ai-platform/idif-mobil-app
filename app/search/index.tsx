import React, { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import {
  SearchField,
  SearchTabs,
  RecentSearches,
  ResultSection,
  IdeaResultRow,
  ProjectResultRow,
  PersonResultRow,
  CampaignResultRow,
  SearchEmpty,
  AskPanel,
  type SearchTabKey,
} from '@/components/features/search';
import { useAuthStore } from '@/store/authStore';
import { type SearchResults } from '@/utils/search';
import { searchService } from '@/services/searchService';
import { useProfileStore } from '@/store/profileStore';
import { useDebounce } from '@/hooks/useDebounce';
import { AI_ASSIST_ENABLED } from '@/constants/config';

const EMPTY_RESULTS: SearchResults = {
  ideas: [],
  projects: [],
  people: [],
  campaigns: [],
};

export default function GlobalSearchScreen() {
  const router = useRouter();
  const activeDid = useAuthStore((s) => s.activeDid);
  const addRecentSearch = useProfileStore((s) => s.addRecentSearch);

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTabKey>('all');
  const [remote, setRemote] = useState<{
    q: string;
    results: SearchResults;
  } | null>(null);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) return;
    let cancelled = false;
    searchService
      .query(q)
      .then((found) => {
        if (!cancelled) setRemote({ q, results: found });
      })
      .catch(() => {
        // Keep the derived empty state; the query can be retried.
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, activeDid]);

  const results: SearchResults =
    debouncedQuery.trim() && remote?.q === debouncedQuery
      ? remote.results
      : EMPTY_RESULTS;

  useEffect(() => {
    if (debouncedQuery.trim().length >= 3) {
      addRecentSearch(debouncedQuery.trim());
    }
  }, [debouncedQuery, addRecentSearch]);

  const hasResults =
    results.ideas.length > 0 ||
    results.projects.length > 0 ||
    results.people.length > 0 ||
    results.campaigns.length > 0;

  const isQueryEmpty = !query.trim();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />

      {/* Top Search Bar */}
      <View className="flex-row items-center px-4 py-3 border-b border-border/40 gap-3">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          className="w-10 h-10 items-center justify-center rounded-xl bg-surface/60 active:bg-surface"
        >
          <ArrowLeft size={20} color="#E9E1D8" />
        </Pressable>

        <SearchField
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          autoFocus={true}
        />
      </View>

      {/* Tabs */}
      <SearchTabs activeTab={activeTab} onChangeTab={setActiveTab} />

      {/* Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {AI_ASSIST_ENABLED && activeTab === 'ask' ? (
          <AskPanel />
        ) : isQueryEmpty ? (
          <RecentSearches onSelectQuery={setQuery} />
        ) : !hasResults ? (
          <SearchEmpty query={query} onClear={() => setQuery('')} />
        ) : (
          <View className="p-4">
            {/* Ideas Section */}
            {(activeTab === 'all' || activeTab === 'ideas') && (
              <ResultSection
                title="Ideas"
                count={results.ideas.length}
                showSeeAll={activeTab === 'all'}
                onSeeAll={() => setActiveTab('ideas')}
              >
                {(activeTab === 'all' ? results.ideas.slice(0, 3) : results.ideas).map(
                  (idea, idx, arr) => (
                    <IdeaResultRow
                      key={idea.id}
                      idea={idea}
                      last={idx === arr.length - 1}
                    />
                  )
                )}
              </ResultSection>
            )}

            {/* Projects Section */}
            {(activeTab === 'all' || activeTab === 'projects') && (
              <ResultSection
                title="Projects"
                count={results.projects.length}
                showSeeAll={activeTab === 'all'}
                onSeeAll={() => setActiveTab('projects')}
              >
                {(activeTab === 'all' ? results.projects.slice(0, 3) : results.projects).map(
                  (project, idx, arr) => (
                    <ProjectResultRow
                      key={project.id}
                      project={project}
                      last={idx === arr.length - 1}
                    />
                  )
                )}
              </ResultSection>
            )}

            {/* People Section */}
            {(activeTab === 'all' || activeTab === 'people') && (
              <ResultSection
                title="People"
                count={results.people.length}
                showSeeAll={activeTab === 'all'}
                onSeeAll={() => setActiveTab('people')}
              >
                {(activeTab === 'all' ? results.people.slice(0, 3) : results.people).map(
                  (person, idx, arr) => (
                    <PersonResultRow
                      key={person.did}
                      person={person}
                      last={idx === arr.length - 1}
                    />
                  )
                )}
              </ResultSection>
            )}

            {/* Campaigns Section */}
            {(activeTab === 'all' || activeTab === 'campaigns') && (
              <ResultSection
                title="Campaigns"
                count={results.campaigns.length}
                showSeeAll={activeTab === 'all'}
                onSeeAll={() => setActiveTab('campaigns')}
              >
                {(activeTab === 'all' ? results.campaigns.slice(0, 3) : results.campaigns).map(
                  (campaign, idx, arr) => (
                    <CampaignResultRow
                      key={campaign.id}
                      campaign={campaign}
                      last={idx === arr.length - 1}
                    />
                  )
                )}
              </ResultSection>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
