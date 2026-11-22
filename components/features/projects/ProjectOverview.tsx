import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, Settings2, FileSignature } from "lucide-react-native";
import { KeyFacts } from "./KeyFacts";
import type { Project } from "@/types";
import { usePublishStore } from "@/store/publishStore";
import { ProjectProgress } from "./ProjectProgress";

export interface ProjectOverviewProps {
  project: Project;
}

export function ProjectOverview({
  project,
}: ProjectOverviewProps): React.JSX.Element {
  const router = useRouter();
  const { resumeDraft } = usePublishStore();

  const isDraft = project.status === "draft";
  const isPublished = project.status === "published";

  function handleMainAction() {
    if (isDraft) {
      resumeDraft({
        title: project.title,
        description: project.description,
        category: project.category as 'Ideas' | 'Projects' | 'Mobile Apps' | 'Prototypes',
        files: [],
      });
      router.push("/publish");
    } else {
      router.push(`/proof/${project.id}`);
    }
  }

  function handleSecondaryAction() {
    router.push(`/projects/${project.id}/team`);
  }

  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 40, gap: 32 }}>
      <KeyFacts project={project} />
      <ProjectProgress project={project} />

      {isPublished && (
        <View style={{ gap: 12 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 16,
                color: "#E9E1D8",
              }}
            >
              Recent Protocol Activity
            </Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text
                style={{
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 10,
                  color: "#FFBB39",
                }}
              >
                Live Sync
              </Text>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#61DE97",
                }}
              />
            </View>
          </View>
          <View
            style={{
              padding: 16,
              backgroundColor: "#1E1B16",
              borderRadius: 12,
              flexDirection: "row",
              gap: 16,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(255,187,57,0.1)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FileSignature size={20} color="#FFBB39" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={{
                    fontFamily: "PlusJakartaSans_600SemiBold",
                    fontSize: 14,
                    color: "#E9E1D8",
                  }}
                >
                  Notarization Deed Confirmed
                </Text>
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 10,
                    color: "#9D8F7A",
                  }}
                >
                  2h ago
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: "Inter_400Regular",
                  fontSize: 12,
                  color: "#D5C4AE",
                }}
              >
                Dual multi-signature notarization deed issued under
                cryptographic ledger authority.
              </Text>
            </View>
          </View>
        </View>
      )}

      <View style={{ gap: 12 }}>
        <Pressable
          onPress={handleMainAction}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            height: 48,
            borderRadius: 12,
            backgroundColor: "#FFBB39",
            opacity: pressed ? 0.9 : 1,
            shadowColor: "#E0A01B",
            shadowOpacity: 0.1,
            shadowRadius: 10,
            elevation: 2,
          })}
          accessibilityRole="button"
        >
          <Text
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 16,
              color: "#432C00",
            }}
          >
            {isDraft
              ? "Continue publishing"
              : "View Cryptographic Proof & Certificate"}
          </Text>
          <ArrowRight size={18} color="#432C00" />
        </Pressable>

        {!isDraft && (
          <Pressable
            onPress={handleSecondaryAction}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              height: 48,
              borderRadius: 12,
              backgroundColor: "#231F1A",
              opacity: pressed ? 0.9 : 1,
            })}
            accessibilityRole="button"
          >
            <Settings2 size={18} color="#D5C4AE" />
            <Text
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 16,
                color: "#E9E1D8",
              }}
            >
              Manage Team & Escrow
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
