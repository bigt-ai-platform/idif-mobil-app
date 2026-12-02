import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useProject } from '@/hooks/useProject';
import { ProofCertificateCard } from '@/components/features/projects/ProofCertificateCard';
import { LicenseSection } from '@/components/features/licensing/LicenseSection';
import { OwnershipSection } from '@/components/features/licensing/OwnershipSection';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';

export default function ProjectProofScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { project, loading } = useProject(id);
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 }}>
        <ActivityIndicator size="large" color="#FFBB39" />
      </View>
    );
  }

  if (project && project.status !== 'published') {
    return (
      <View style={{ padding: 32, alignItems: 'center', gap: 12 }}>
        <Text
          style={{
            fontFamily: 'PlusJakartaSans_600SemiBold',
            fontSize: 18,
            color: '#E9E1D8',
            textAlign: 'center',
          }}
        ><T k="auto.2f7796c29d">{"No Proof Available"}</T></Text>
        <Text
          style={{
            fontFamily: 'Inter_400Regular',
            fontSize: 14,
            color: '#D5C4AE',
            textAlign: 'center',
          }}
        ><T k="auto.0630a2546f">{"This project has not been published to the cryptographic ledger yet."}</T></Text>
      </View>
    );
  }

  // Find the IP asset linked by this project; never fall back to an unrelated
  // first asset (that could show another project's proof).
  const linked = state.projects.find((entry) => entry.id === id);
  const asset = linked?.ipId
    ? state.ipAssets.find((entry) => entry.ipId === linked.ipId)
    : undefined;

  if (!asset) {
    return (
      <View style={{ padding: 32, alignItems: 'center', gap: 12 }}>
        <Text
          style={{
            fontFamily: 'PlusJakartaSans_600SemiBold',
            fontSize: 18,
            color: '#E9E1D8',
            textAlign: 'center',
          }}
        ><T k="auto.2f7796c29d">{"No Proof Available"}</T></Text>
        <Text
          style={{
            fontFamily: 'Inter_400Regular',
            fontSize: 14,
            color: '#D5C4AE',
            textAlign: 'center',
          }}
        ><T k="auto.391875da3b">{"This project is not linked to an anchored IP registration."}</T></Text>
      </View>
    );
  }

  const targetIpId = asset.ipId;
  const currentOwner =
    state.currentOwnerByIpId?.[targetIpId] ?? project?.ownerId ?? asset.ownerDid ?? activeDid;
  const isOwner = currentOwner === activeDid;
  const licenses = state.licenses.filter((l) => l.ipId === targetIpId);

  return (
    <View style={{ paddingHorizontal: 20 }}>
      <ProofCertificateCard projectId={targetIpId} />
      <LicenseSection ipId={targetIpId} licenses={licenses} isOwner={isOwner} />
      <OwnershipSection ipId={targetIpId} ownerDid={currentOwner} isOwner={isOwner} />
    </View>
  );
}
