import React from "react";
import { View, ScrollView } from "react-native";
import { Slot, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useProject } from "@/hooks/useProject";
import { Header } from "@/components/ui";
import { ProjectTabs } from "@/components/features/projects/ProjectTabs";
import { ProjectHeaderBlock } from "@/components/features/projects/ProjectHeader";
import { ProjectHeaderSkeleton } from "@/components/features/projects/ProjectHeaderSkeleton";
import { colors, spacing } from "@/constants/token";
import { ProjectsEmpty } from "@/components/features/projects/ProjectsEmpty";
import { useRouter } from "expo-router";

export default function ProjectDetailLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { project, loading } = useProject(id);
  const router = useRouter();

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.surface }}
      edges={["top", "left", "right"]}
    >
      <Header title="Project Detail" onBack={() => router.push("/projects")} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View
          style={{ paddingHorizontal: spacing.margin, paddingTop: spacing.md }}
        >
          {loading ? (
            <ProjectHeaderSkeleton />
          ) : project ? (
            <ProjectHeaderBlock project={project} />
          ) : (
            <ProjectsEmpty />
          )}
        </View>

        <View
          style={{
            borderBottomWidth: 1,
            borderBottomColor: colors.surfaceContainerHigh,
            marginVertical: spacing.lg,
          }}
        >
          <ProjectTabs projectId={id} />
        </View>

        {project ? <Slot /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
