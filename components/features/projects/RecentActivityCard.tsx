import React from "react";
import { View, Text, Pressable } from "react-native";
import { BadgeCheck, ExternalLink } from "lucide-react-native";
import { colors, spacing, radius, typography } from "@/constants/token";

export function RecentActivityCard() {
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
        <Text style={[typography.titleSm, { color: colors.onSurface }]}>
          Recent Protocol Activity
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={[typography.labelXs, { color: colors.primary }]}>
            Live Sync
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
                Notarization Deed Confirmed
              </Text>
              <Text style={[typography.labelXs, { color: colors.outline }]}>
                2h ago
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
              Dual multi-signature notarization deed issued under cryptographic
              ledger authority.
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                marginTop: 10,
              }}
            >
              <Pressable
                style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
              >
                <Text style={[typography.labelMd, { color: colors.primary }]}>
                  View Certificate
                </Text>
                <ExternalLink size={14} color={colors.primary} />
              </Pressable>
              <Text style={{ color: colors.outline, fontSize: 12 }}>•</Text>
              <Text
                style={[
                  typography.mono,
                  { fontSize: 11, color: colors.outline },
                ]}
              >
                Tx #772b...189a
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
