import React from "react";
import { View, Text } from "react-native";
import { BadgeCheck } from "lucide-react-native";
import type { Project } from "@/types";
import { colors, spacing, radius, typography } from "@/constants/token";

export function ProjectHeaderBlock({ project }: { project: Project }) {
  const status = deriveStatusChip(project.status);

  return (
    <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
      {/* Row: status pill + category chip (flex-wrap, gap-space-xs, mb-1) */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: spacing.xs,
          marginBottom: 4,
        }}
      >
        {/* Status pill: bg-tertiary/15 text-tertiary font-label-md rounded-full px-2.5 py-1 */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: radius.full,
            backgroundColor: "rgba(97,222,151,0.15)",
          }}
        >
          {/* w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse */}
          <View
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.tertiary,
            }}
          />
          <Text style={[typography.labelMd, { color: colors.tertiary }]}>
            {status.label}
          </Text>
          {status.verified && <BadgeCheck size={14} color={colors.primary} />}
        </View>

        {/* Category chip: bg-surface-container-high text-on-surface-variant rounded-full */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: radius.full,
            backgroundColor: colors.surfaceContainerHigh,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.secondaryContainer,
            }}
          />
          <Text
            style={[typography.labelMd, { color: colors.onSurfaceVariant }]}
          >
            {project.category}
          </Text>
        </View>
      </View>

      {/* Title: font-headline-xl-mobile text-headline-xl-mobile */}
      <Text style={[typography.headlineXlMobile, { color: colors.onSurface }]}>
        {project.title}
      </Text>

      {/* Description: font-body-md leading-relaxed */}
      {project.description ? (
        <Text
          style={[
            typography.bodyMd,
            { color: colors.onSurfaceVariant, lineHeight: 22 },
          ]}
        >
          {project.description}
        </Text>
      ) : null}

      {/* Contributor strip: flex justify-between mt-space-xs p-space-sm rounded-xl bg-surface-container-low */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: spacing.xs,
          padding: spacing.sm,
          borderRadius: radius.xl,
          backgroundColor: colors.surfaceContainerLow,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          {/* Avatar stack: flex -space-x-2 overflow-hidden */}
          <View style={{ flexDirection: "row" }}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: colors.surfaceContainer,
                  borderWidth: 2,
                  borderColor: colors.surfaceContainerLow,
                  marginLeft: i === 0 ? 0 : -8,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={[
                    typography.labelXs,
                    { color: colors.onSurfaceVariant },
                  ]}
                >
                  {String.fromCharCode(65 + i)}
                </Text>
              </View>
            ))}
            {/* +1 badge: h-7 w-7 bg-surface-container-highest text-primary font-label-xs */}
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: colors.surfaceContainerHighest,
                borderWidth: 2,
                borderColor: colors.surfaceContainerLow,
                marginLeft: -8,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={[typography.labelXs, { color: colors.primary }]}>
                +1
              </Text>
            </View>
          </View>

          <Text
            style={[typography.labelMd, { color: colors.onSurfaceVariant }]}
          >
            {project.collaborators.length + 1} Key Contributors
          </Text>
        </View>

        {/* Escrow pill */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.xs,
          }}
        >
          <Text style={[typography.labelMd, { color: colors.primary }]}>◈</Text>
          <Text style={[typography.labelMd, { color: colors.primary }]}>
            $120k Escrowed
          </Text>
        </View>
      </View>
    </View>
  );
}

function deriveStatusChip(status: Project["status"]) {
  switch (status) {
    case "published":
      return { label: "Verified & Anchored", verified: true };
    case "pending":
    case "protected" as never:
      return { label: "Timestamped", verified: false };
    case "draft":
      return { label: "Draft", verified: false };
    default:
      return { label: "Draft", verified: false };
  }
}
