import { T } from '@/components/ui/T';
import React from "react";
import { View, Text, Pressable } from "react-native";
import {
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

function protectionLabel(project: Project | null): string {
  switch (project?.ipKind) {
    case "patent":
      return "Patent Prior Art (WIPO)";
    case "trademark":
      return "Trademark";
    case "design":
      return "Design";
    case "tradesecret":
      return "Trade Secret";
    case "copyright":
      return "Copyright";
    default:
      return "Not specified";
  }
}

function shortDid(did: string | undefined): string {
  if (!did) return "Not linked";
  if (did.length <= 24) return did;
  return `${did.slice(0, 14)}…${did.slice(-6)}`;
}

function attestedAt(project: Project | null): { date: string; time: string } {
  const value = project?.publishedAt ?? project?.createdAt;
  if (!value) return { date: "Not published", time: "—" };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: "Not published", time: "—" };
  return {
    date: parsed.toLocaleDateString(),
    time: parsed.toLocaleTimeString(),
  };
}

export function CryptoFactsSection({
  project,
  loading,
}: {
  project: Project | null;
  loading: boolean;
}) {
  const attested = attestedAt(project);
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
          <Text style={[typography.headlineMd, { color: colors.onSurface }]}><T k="auto.e31eea1286">{"Cryptographic Facts"}</T></Text>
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
            {loading ? "Loading" : "Ledger record"}
          </Text>
        </View>
      </View>

      {/* Facts grid: grid grid-cols-1 gap-space-sm */}
      <View style={{ gap: spacing.sm }}>
        <FactCard
          icon={<Shield size={20} color={colors.primary} />}
          label="Protection Framework"
          title={protectionLabel(project)}
          subtitle="Registered IP kind; not a legal opinion"
        />

        <FactCard
          icon={<Database size={20} color={colors.tertiary} />}
          label="Ledger Anchor"
          titleNode={
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 6,
              }}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.titleSm,
                  { color: colors.onSurface, flexShrink: 1 },
                ]}
              ><T k="auto.c3fe714f81">{"Bigt-AI · IDIF"}</T></Text>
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
                  {project?.status ?? "pending"}
                </Text>
              </View>
            </View>
          }
          subtitle={
            project?.txId
              ? `Record ${project.txId.slice(0, 10)}…${project.txId.slice(-6)}`
              : "No ledger transaction yet"
          }
        />

        <MerkleCard hash={project?.hash ?? ""} />

        {/* Bento grid: grid grid-cols-2 gap-space-sm */}
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <BentoCard
            icon={<Clock size={16} color={colors.outline} />}
            label="Attested"
            value={attested.date}
            sub={attested.time}
          />
          <BentoCard
            icon={<Lock size={16} color={colors.outline} />}
            label="File storage"
            value="Gateway"
            sub="Unencrypted"
          />
        </View>

        {/* Project owner block */}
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
                {project?.ownerId?.slice(0, 1).toUpperCase() ?? "?"}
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
              ><T k="auto.1cb39ae417">{"Project Owner"}</T></Text>
              <Text
                numberOfLines={1}
                style={[typography.titleSm, { color: colors.onSurface }]}
              >
                {shortDid(project?.ownerId)}
              </Text>
              <Text
                numberOfLines={1}
                style={[typography.labelXs, { color: colors.primary }]}
              >
                {project?.ownerId?.startsWith("did:") ? "did:key identity" : "—"}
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
          ><T k="auto.8d8c090f37">{"SHA-256 Digest"}</T></Text>
        </View>
        <Text style={[typography.labelXs, { color: colors.tertiary }]}>
          {hash ? "SHA-256 digest" : "Not available"}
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
          {hash || "—"}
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
