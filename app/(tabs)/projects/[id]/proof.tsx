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
        >
          No Proof Available
        </Text>
        <Text
          style={{
            fontFamily: 'Inter_400Regular',
            fontSize: 14,
            color: '#D5C4AE',
            textAlign: 'center',
          }}
        >
          This project has not been published to the cryptographic ledger yet.
        </Text>
      </View>
    );
  }

  // Find linked IP asset and current owner
  const asset =
    state.ipAssets.find(
      (a) => a.ipId === id || a.ipId === (project as any)?.ipId || a.title === project?.title
    ) ?? state.ipAssets[0];

  const targetIpId = asset?.ipId ?? id ?? 'default-ip';
  const currentOwner =
    state.currentOwnerByIpId?.[targetIpId] ?? project?.ownerId ?? asset?.ownerDid ?? activeDid;
  const isOwner = currentOwner === activeDid;
  const licenses = state.licenses.filter((l) => l.ipId === targetIpId);

  return (
    <View style={{ paddingHorizontal: 20 }}>
      <ProofCertificateCard projectId={id || 'proj_001'} />
      <LicenseSection ipId={targetIpId} licenses={licenses} isOwner={isOwner} />
      <OwnershipSection ipId={targetIpId} ownerDid={currentOwner} isOwner={isOwner} />
    </View>
  );
}
