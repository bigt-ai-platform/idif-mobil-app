import React from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@/components/ui";
import { ProjectProgress } from "@/components/features/ledger/ProjectProgress";
import { useIdifState } from "@/hooks/useIdifState";
import { useAuthStore } from "@/store/authStore";
import { chainService } from "@/services/chainService";
import { useLedgerStore } from "@/store/ledgerStore";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useProject } from "@/hooks/useProject";
import { CryptoFactsSection } from "@/components/features/projects/CryptoFactsSection";
import { RecentActivityCard } from "@/components/features/projects/RecentActivityCard";
import { QuickActions } from "@/components/features/projects/QuickActions";
import { colors, spacing } from "@/constants/token";

export default function ProjectOverviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { project, loading } = useProject(id);
  const router = useRouter();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const records = useLedgerStore((s) => s.records);
  async function addVersion() {
    const asset =
      state.ipAssets.find((item) => item.ipId === project?.id) ??
      state.ipAssets[0];
    if (!asset) {
      Alert.alert(
        "No published IP record",
        "Publish a record before adding a version.",
      );
      return;
    }
    if (walletLocked) {
      router.push("/wallet-locked?returnTo=version");
      return;
    }
    const source = [...records]
      .reverse()
      .find(
        (r) =>
          r.type === "ip-register" &&
          (r.payload as { ipId: string }).ipId === asset.ipId,
      );
    if (!source) return;
    const p =
      source.payload as import("@/types/records").PayloadMap["ip-register"];
    const nextVersion = (p.version ?? 1) + 1;
    const { computeFingerprint } = await import("@/services/publishService");
    const docHash = computeFingerprint({
      title: `${p.title} v${nextVersion}`,
      description: project?.description ?? p.title,
      category: "Projects",
      protection: p.kind,
      files: [],
    });
    try {
      const result = await chainService.anchor(
        "ip-register",
        {
          ...p,
          docHash,
          docCid: `${p.docCid}-v${nextVersion}`,
          version: nextVersion,
        },
        { from: activeDid, to: asset.ipId },
      );
      Alert.alert(
        "Version anchored",
        `New version submitted. Transaction ${result.txid.slice(0, 12)}…`,
      );
    } catch (error) {
      Alert.alert(
        "Unable to add version",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <View style={{ paddingHorizontal: spacing.margin, gap: spacing.lg }}>
      <CryptoFactsSection project={project} loading={loading} />
      <ProjectProgress state={state} projectId={project?.id} />
      <Button
        label="Add new version"
        variant="secondary"
        onPress={() => {
          void addVersion();
        }}
      />
      <RecentActivityCard />
      {/* <QuickActions projectId={id} /> */}
    </View>
  );
}
