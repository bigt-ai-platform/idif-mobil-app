import React, { useState, useEffect, useCallback } from "react";
import { ScrollView, View } from "react-native";
import { Screen, EmptyState } from "@/components/ui";
import {
  HomeAppBar,
  HomeHeader,
  StatStrip,
  FeaturedProjectCard,
  ThreeClicksSection,
  ActivityList,
  PublishCta,
  HomeSkeleton,
} from "@/components/features/home";
import {
  FeedSegments,
  FeedComposer,
  FeedList,
  FeedSkeleton,
  type FeedTab,
} from "@/components/features/feed";
import { feedService } from "@/services/feedService";
import type { ProjectedPost } from "@/domain/projectors";
import { useDashboard } from "@/hooks/useDashboard";
import { useRouter } from "expo-router";
import { Text } from "react-native";
import { Chip } from "@/components/ui";
import { useAuthStore } from "@/store/authStore";
import { useIdifState } from "@/hooks/useIdifState";
import { ProjectProgress } from "@/components/features/ledger/ProjectProgress";
import { MatchesSection } from "@/components/features/matching/MatchesSection";
import { DemoModeBanner } from "@/components/features/system";
import { useT } from "@/hooks/useT";
import { isBackendLive } from "@/services/backend/config";

export default function HomeScreen() {
  const { data, loading, error, refresh } = useDashboard();
  const router = useRouter();
  const { t } = useT();
  const ledgerState = useIdifState();
  const setPersona = useAuthStore((s) => s.setPersona);
  const personaName = useAuthStore((s) => s.personaName);
  const activeDid = useAuthStore((s) => s.activeDid);
  const storedRole = useAuthStore((s) => s.user?.role);
  const role =
    storedRole ??
    (personaName === "Talia Osei"
      ? "investor"
      : personaName === "NimbusWorks GmbH"
        ? "supporter"
        : personaName === "Ben Iro"
          ? "freelancer"
          : "creator");
  const [homeMode, setHomeMode] = useState<"Dashboard" | "Discover">(
    role === "investor" || role === "supporter" ? "Discover" : "Dashboard",
  );
  const [feedTab, setFeedTab] = useState<FeedTab>("for-you");
  const [feedPosts, setFeedPosts] = useState<ProjectedPost[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);

  const loadFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const posts = await feedService.list({ tab: feedTab, currentDid: activeDid });
      setFeedPosts(posts);
    } catch {
      // fallback to projected posts
      setFeedPosts(ledgerState.posts || []);
    } finally {
      setFeedLoading(false);
    }
  }, [feedTab, activeDid, ledgerState.posts]);

  useEffect(() => {
    if (homeMode !== "Discover") return;
    // Defer one microtask so the feed fetch cannot set state synchronously
    // inside the effect (React Compiler's cascading-render check).
    void Promise.resolve()
      .then(loadFeed)
      .catch(() => undefined);
  }, [homeMode, feedTab, loadFeed]);

  const handleRefresh = async () => {
    await refresh();
    if (homeMode === "Discover") {
      await loadFeed();
    }
  };

  if (loading) {
    return <HomeSkeleton appBar={<HomeAppBar />} />;
  }

  if (error) {
    return (
      <Screen padded header={<HomeAppBar />}>
        <EmptyState
          title={t("errors.generic", "Error Loading Dashboard")}
          description={error.message}
          actionLabel={t("common.retry", "Retry")}
          onAction={refresh}
        />
      </Screen>
    );
  }

  const isEmpty =
    !data || (data.summary.publishedProjects === 0 && !data.featuredProject);

  return (
    <Screen scroll onRefresh={handleRefresh} padded={false} header={<HomeAppBar />}>
      <DemoModeBanner />
      <View className="px-5 pt-3 pb-32 gap-y-6">
        <Text className="text-xs uppercase tracking-widest text-muted">
          {isBackendLive ? t("home.account", "Account") : t("home.persona", "Persona")} · {personaName}
        </Text>
        {!isBackendLive && (
        <ScrollView horizontal className="flex-row gap-1 overflow-x-auto">
          {[
            {
              name: "Dr. Ada Okoye",
              role: "creator",
              did: "did:idif:ada-okoye",
            },
            { name: "Ben Iro", role: "freelancer", did: "did:idif:ben-iro" },
            {
              name: "Talia Osei",
              role: "investor",
              did: "did:idif:talia-osei",
            },
            {
              name: "NimbusWorks GmbH",
              role: "supporter",
              did: "did:idif:nimbusworks",
            },
            {
              name: "Neelesh Chaudhary",
              role: "creator",
              did: "did:idif:neelesh-chaudhary",
            },
          ].map((p) => (
            <Chip
              key={p.did}
              label={p.name}
              selected={personaName === p.name}
              onPress={() => {
                setPersona(
                  p.name,
                  p.role as "creator" | "freelancer" | "investor" | "supporter",
                  p.did,
                );
                setHomeMode(
                  p.role === "investor" || p.role === "supporter"
                    ? "Discover"
                    : "Dashboard",
                );
              }}
            />
          ))}
        </ScrollView>
        )}
        <View className="flex-row gap-2">
          <Chip
            label={t("home.discover", "Discover")}
            selected={homeMode === "Discover"}
            onPress={() => setHomeMode("Discover")}
          />
          <Chip
            label={t("home.dashboard", "Dashboard")}
            selected={homeMode === "Dashboard"}
            onPress={() => setHomeMode("Dashboard")}
          />
        </View>
        {homeMode === "Discover" ? (
          <View className="gap-y-3">
            <FeedSegments activeTab={feedTab} onChangeTab={setFeedTab} />
            <FeedComposer onPublished={loadFeed} />
            {feedLoading ? (
              <FeedSkeleton />
            ) : (
              <FeedList posts={feedPosts} tab={feedTab} />
            )}
          </View>
        ) : (
          <>
            <HomeHeader
              publishedProjects={data?.summary.publishedProjects ?? 0}
            />
            <StatStrip summary={data?.summary} />
            {isEmpty ? (
              <EmptyState
                title={t("emptyState.title", "Welcome to IDIF")}
                description={t("emptyState.desc", "Publish your first idea to get started.")}
                onAction={() => router.push("/(tabs)/publish")}
              />
            ) : (
              <>
                <FeaturedProjectCard project={data?.featuredProject} />
                <MatchesSection />
                <ProjectProgress state={ledgerState} compact />
                {role === "creator" ? <ThreeClicksSection /> : null}
                <ActivityList items={data?.activity || []} />
              </>
            )}
            <PublishCta />
          </>
        )}
      </View>
    </Screen>
  );
}
