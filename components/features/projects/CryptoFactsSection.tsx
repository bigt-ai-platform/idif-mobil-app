import React from "react";
import { View, Text, Pressable } from "react-native";
import {
  Gavel,
  Shield,
  Database,
  Fingerprint,
  Clock,
  Lock,
  BadgeCheck,
  Copy,
  Check,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import type { Project } from "@/types";
import { colors, spacing, radius, typography } from "@/constants/token";

export function CryptoFactsSection({
  project,
  loading,
}: {
  project: Project | null;
  loading: boolean;
}) {
  return (
    <View style={{ gap: spacing.md }}>
      {/* Section header: flex justify-between (icon+title | Immutable chip) */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <Text style={[typography.headlineMd, { color: colors.onSurface }]}>
            Cryptographic Facts
          </Text>
        </View>
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: 2,
            backgroundColor: colors.surfaceContainerLowest,
            borderRadius: radius.DEFAULT,
          }}
        >
          <Text
            style={[
              typography.labelXs,
              {
                color: colors.outline,
                letterSpacing: 1.2,
                textTransform: "uppercase",
              },
            ]}
          >
            Immutable
          </Text>
        </View>
      </View>

      {/* Facts grid: grid grid-cols-1 gap-space-sm */}
      <View style={{ gap: spacing.sm }}>
        <FactCard
          icon={<Shield size={20} color={colors.primary} />}
          label="Protection Framework"
          title="Patent Prior Art (WIPO Rule 34)"
          subtitle="Defensive international disclosure threshold guaranteed"
        />

        <FactCard
          icon={<Database size={20} color={colors.tertiary} />}
          label="Ledger Anchor"
          titleNode={
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.titleSm,
                  { color: colors.onSurface, flexShrink: 1 },
                ]}
              >
                Ethereum Mainnet
              </Text>
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: radius.DEFAULT,
                  backgroundColor: colors.surfaceContainerHigh,
                }}
              >
                <Text
                  style={[
                    typography.mono,
                    { fontSize: 11, color: colors.primary },
                  ]}
                >
                  #19,842,015
                </Text>
              </View>
            </View>
          }
          subtitle="Finalized with 1,294 epoch confirmations"
        />

        <MerkleCard
          hash={
            project?.hash ?? "0x8f921f0a47eb38b939c89012a9cbf44d8b9e1150893b8e2"
          }
        />

        {/* Bento grid: grid grid-cols-2 gap-space-sm */}
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <BentoCard
            icon={<Clock size={16} color={colors.outline} />}
            label="Attested"
            value="Oct 24, 2024"
            sub="14:38:12 UTC"
          />
          <BentoCard
            icon={<Lock size={16} color={colors.outline} />}
            label="Enclave"
            value="ZK-IPFS"
            sub="Sharded (26.0 MB)"
          />
        </View>

        {/* Primary Inventor block */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: spacing.md,
            borderRadius: radius.xl,
            backgroundColor: colors.surfaceContainerLow,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              flex: 1,
              minWidth: 0,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.surfaceContainer,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={[typography.labelMd, { color: colors.onSurfaceVariant }]}
              >
                A
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                style={[
                  typography.labelXs,
                  {
                    color: colors.outline,
                    letterSpacing: 1.2,
                    textTransform: "uppercase",
                  },
                ]}
              >
                Primary Inventor
              </Text>
              <Text
                numberOfLines={1}
                style={[typography.titleSm, { color: colors.onSurface }]}
              >
                Aurora Solitude
              </Text>
              <Text
                numberOfLines={1}
                style={[typography.labelXs, { color: colors.primary }]}
              >
                @aurora.solitude
              </Text>
            </View>
          </View>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.surfaceContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BadgeCheck size={18} color={colors.onSurfaceVariant} />
          </View>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function FactCard({
  icon,
  label,
  title,
  titleNode,
  subtitle,
}: {
  icon: React.ReactNode;
  label: string;
  title?: string;
  titleNode?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceContainerLow,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: radius.lg,
          backgroundColor: colors.surfaceContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={[
            typography.labelXs,
            {
              color: colors.outline,
              letterSpacing: 1.2,
              textTransform: "uppercase",
            },
          ]}
        >
          {label}
        </Text>
        {titleNode ?? (
          <Text
            numberOfLines={1}
            style={[typography.titleSm, { color: colors.onSurface }]}
          >
            {title}
          </Text>
        )}
        {subtitle ? (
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
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function MerkleCard({ hash }: { hash: string }) {
  const [copied, setCopied] = React.useState(false);

  const onCopy = async () => {
    await Clipboard.setStringAsync(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View
      style={{
        padding: spacing.md,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceContainerLow,
        gap: spacing.xs,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Fingerprint size={13} color={colors.primary} />
          <Text
            style={[
              typography.labelXs,
              {
                color: colors.outline,
                letterSpacing: 1.2,
                textTransform: "uppercase",
              },
            ]}
          >
            Merkle Root Hash
          </Text>
        </View>
        <Text style={[typography.labelXs, { color: colors.tertiary }]}>
          SHA-256 Validated
        </Text>
      </View>

      <Pressable
        onPress={onCopy}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: colors.surfaceContainerLowest,
          padding: 10,
          borderRadius: radius.lg,
          marginTop: 4,
        }}
      >
        <Text
          numberOfLines={1}
          style={[
            typography.mono,
            {
              color: colors.primaryFixedDim,
              flex: 1,
              marginRight: 8,
              letterSpacing: -0.3,
            },
          ]}
        >
          {hash}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {copied ? (
            <Check size={18} color={colors.tertiary} />
          ) : (
            <Copy size={18} color={colors.onSurfaceVariant} />
          )}
          <Text
            style={[
              typography.labelXs,
              { color: copied ? colors.tertiary : colors.onSurfaceVariant },
            ]}
          >
            {copied ? "Copied!" : "Copy"}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

function BentoCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        padding: spacing.md,
        borderRadius: radius.xl,
        backgroundColor: colors.surfaceContainerLow,
        gap: spacing.xs,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {icon}
        <Text
          style={[
            typography.labelXs,
            {
              color: colors.outline,
              letterSpacing: 1.2,
              textTransform: "uppercase",
            },
          ]}
        >
          {label}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        style={[typography.titleSm, { color: colors.onSurface, marginTop: 4 }]}
      >
        {value}
      </Text>
      <Text
        numberOfLines={1}
        style={[typography.labelXs, { color: colors.onSurfaceVariant }]}
      >
        {sub}
      </Text>
    </View>
  );
}
