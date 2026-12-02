import React from "react";
import { View, Text, Pressable } from "react-native";
import { FolderGit2 } from "lucide-react-native";
import { useRouter } from "expo-router";
import type { ProjectSearchResult } from "@/utils/search";

interface ProjectResultRowProps {
  project: ProjectSearchResult;
  last?: boolean;
}

export function ProjectResultRow({ project, last }: ProjectResultRowProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(`/(tabs)/projects/${project.id}` as any)}
      className={`py-3 flex-row items-center justify-between active:bg-surface/40 ${
        !last ? "border-b border-border/30" : ""
      }`}
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className="w-9 h-9 rounded-xl bg-blue-500/10 items-center justify-center mr-3">
          <FolderGit2 size={18} color="#60A5FA" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-text" numberOfLines={1}>
            {project.title}
          </Text>
          <View className="flex-row items-center gap-2 mt-0.5">
            <Text className="text-xs text-primary capitalize">
              {project.stage}
            </Text>
            {project.rolesNeeded.length > 0 ? (
              <Text className="text-xs text-muted" numberOfLines={1}>
                Needs: {project.rolesNeeded.slice(0, 2).join(", ")}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <Text className="text-xs text-muted capitalize">
        {project.visibility}
      </Text>
    </Pressable>
  );
}
