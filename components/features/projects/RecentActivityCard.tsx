import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { BadgeCheck, ExternalLink } from "lucide-react-native";
import { colors, spacing, radius, typography } from "@/constants/token";
import type { Project } from "@/types";

function relativeTime(value: string | null | undefined): string {
  if (!value) return "—";
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return "—";
  const mins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function RecentActivityCard({ project }: { project: Project | null }) {
  const router = useRouter();
  const time = relativeTime(project?.publishedAt ?? project?.createdAt);
  const confirmed = project?.status === "published";
  const txId = project?.txId ?? null;
  return (
    <View style={{ gap: spacing.xs }}>
      {/* Header row: flex justify-between mb-1 */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 4,
        }}
      >
        <Text style={[typography.titleSm, { color: colors.onSurface }]}><T k="auto.7da407f542">{"Project Record"}</T></Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={[typography.labelXs, { color: colors.primary }]}>
            {confirmed ? "Confirmed" : "Pending"}
          </Text>
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.tertiary,
            }}
          />
        </View>
      </View>

      {/* Card */}
      <View
        style={{
          padding: spacing.md,
          borderRadius: radius.xl,
          backgroundColor: colors.surfaceContainerLow,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: spacing.md,
          }}
        >
          {/* Icon circle: w-9 h-9 bg-primary/10 text-primary */}
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: "rgba(255,187,57,0.10)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BadgeCheck size={20} color={colors.primary} />
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
              }}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.titleSm,
                  { color: colors.onSurface, flex: 1 },
                ]}
              >
                {project?.title ?? "No project record"}
              </Text>
              <Text style={[typography.labelXs, { color: colors.outline }]}>
                {time}
              </Text>
            </View>

            <Text
              style={[
                typography.bodyMd,
                {
                  color: colors.onSurfaceVariant,
                  fontSize: 12,
                  lineHeight: 16,
                  marginTop: 2,
                },
              ]}
            >
              {project
                ? confirmed
                  ? "The project record is confirmed by the IDIF backend."
                  : "The project record is accepted and awaiting confirmation."
                : "Publish a project to create a signed ledger record."}
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                marginTop: 10,
              }}
            >
              {project && confirmed && (
                <Pressable
                  onPress={() =>
                    router.push(`/(tabs)/projects/${project.id}/proof` as never)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="View certificate"
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <Text style={[typography.labelMd, { color: colors.primary }]}><T k="auto.b97fcb61d4">{"View Certificate"}</T></Text>
                  <ExternalLink size={14} color={colors.primary} />
                </Pressable>
              )}
              {txId && (
                <>
                  <Text style={{ color: colors.outline, fontSize: 12 }}>•</Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.mono,
                      { fontSize: 11, color: colors.outline, flexShrink: 1 },
                    ]}
                  >
                    Tx {txId.slice(0, 10)}…{txId.slice(-6)}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
