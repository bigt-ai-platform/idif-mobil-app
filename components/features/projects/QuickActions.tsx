import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, SlidersHorizontal } from "lucide-react-native";
import { colors, spacing, radius, typography } from "@/constants/token";

export function QuickActions({ projectId }: { projectId: string }) {
  const router = useRouter();

  return (
    <View
      style={{
        gap: spacing.sm,
        marginBottom: spacing.xl,
        paddingTop: spacing.xs,
      }}
    >
      {/* Primary: w-full h-12 rounded-xl bg-primary text-on-primary font-title-sm */}
      <Pressable
        onPress={() => router.push(`/proof/${projectId}`)}
        style={{
          height: 48,
          borderRadius: radius.xl,
          backgroundColor: colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          opacity: 1,
          transform: [{ scale: 1 }],
        }}
        accessibilityRole="button"
      >
        <Text style={[typography.titleSm, { color: colors.onPrimary }]}>
          View Cryptographic Proof & Certificate
        </Text>
        <ArrowRight size={18} color={colors.onPrimary} />
      </Pressable>

      {/* Secondary: w-full h-12 rounded-xl bg-surface-container text-on-surface font-title-sm */}
      <Pressable
        onPress={() => router.push(`/projects/${projectId}/team`)}
        style={{
          height: 48,
          borderRadius: radius.xl,
          backgroundColor: colors.surfaceContainer,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          opacity: 1,
          transform: [{ scale: 1 }],
        }}
        accessibilityRole="button"
      >
        <SlidersHorizontal size={18} color={colors.onSurfaceVariant} />
        <Text style={[typography.titleSm, { color: colors.onSurface }]}>
          Manage Team & Escrow
        </Text>
      </Pressable>
    </View>
  );
}
