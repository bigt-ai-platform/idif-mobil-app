import React from "react";
import { View, Text, Pressable } from "react-native";
import {
  ArrowRight,
  Fingerprint,
  Users,
} from "lucide-react-native";
import { FeaturedProject } from "@/types/dashboard";
import { useRouter } from "expo-router";
import { Colors } from "@/constants/theme";
import { useT } from "@/hooks/useT";

export function FeaturedProjectCard({
  project,
}: {
  project?: FeaturedProject;
}) {
  const router = useRouter();
  const { t } = useT();
  if (!project) return null;

  const shortHash = project.hash
    ? project.hash.length > 22
      ? `${project.hash.slice(0, 8)}…${project.hash.slice(-6)}`
      : project.hash
    : null;

  return (
    <View style={{ gap: 12 }}>
      <View className="flex-row items-center justify-between">
        <Text
          style={{
            color: Colors.text,
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
          }}
        >
          {t("home.continueWorking", "Continue working")}
        </Text>
        <Pressable
          onPress={() => router.push("/(tabs)/projects")}
          accessibilityRole="button"
          accessibilityLabel={t("home.viewAllProjects", "View all projects")}
          className="flex-row items-center"
          style={{ gap: 4 }}
          hitSlop={8}
        >
          <Text
            style={{
              color: Colors.primary,
              fontFamily: "Inter_600SemiBold",
              fontSize: 13,
            }}
          >
            {t("home.allProjects", "All projects")}
          </Text>
          <ArrowRight size={14} color={Colors.primary} />
        </Pressable>
      </View>

      <Pressable
        onPress={() => router.push("/(tabs)/projects")}
        accessibilityRole="button"
        accessibilityLabel={t("home.openProject", "Open {{title}}", { title: project.title })}
        style={{
          backgroundColor: Colors.surfaceHigh,
          borderRadius: 12,
          padding: 16,
          gap: 12,
        }}
      >
        <View className="flex-row items-start justify-between" style={{ gap: 8 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              numberOfLines={2}
              style={{
                color: Colors.text,
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 16,
                lineHeight: 22,
              }}
            >
              {project.title}
            </Text>
            {project.status ? (
              <Text
                style={{
                  color: Colors.success,
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                }}
              >
                {project.status === "Protected"
                  ? t("home.protected", "Protected")
                  : project.status === "Published"
                    ? t("home.published", "Published")
                    : project.status === "Draft"
                      ? t("home.draft", "Draft")
                      : project.status}
              </Text>
            ) : null}
          </View>
        </View>

        {shortHash ? (
          <View
            className="flex-row items-center justify-between"
            style={{
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: Colors.surfaceLow,
            }}
          >
            <View className="flex-row items-center" style={{ gap: 8, flex: 1 }}>
              <Fingerprint size={14} color={Colors.primary} />
              <Text
                numberOfLines={1}
                style={{
                  color: Colors.outline,
                  fontFamily: "monospace",
                  fontSize: 11,
                  flexShrink: 1,
                }}
              >
                {shortHash}
              </Text>
            </View>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between">
          <Text
            style={{
              color: Colors.outline,
              fontFamily: "Inter_400Regular",
              fontSize: 12,
            }}
          >
            {project.lastEdited === "From ledger"
              ? t("home.fromLedger", "From ledger")
              : project.lastEdited}
          </Text>
          {project.activeCollaborators > 0 ? (
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <Users size={14} color={Colors.muted} />
              <Text
                style={{
                  color: Colors.muted,
                  fontFamily: "Inter_500Medium",
                  fontSize: 12,
                }}
              >
                {t("home.activeCollaborators", "{{count}} active", {
                  count: project.activeCollaborators,
                })}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}
