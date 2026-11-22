import React, { useState } from 'react';
import { View, Text, ScrollView, StatusBar, TouchableOpacity } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header } from '../../../components/ui/Header';
import {
  KycStatusBlock,
  KycFacts,
  UnlockList,
  PrivacyNote,
  SimulatedProviderSheet,
} from '../../../components/features/identity';
import { useIdifState } from '../../../hooks/useIdifState';
import { useAuthStore } from '../../../store/authStore';
import { useT } from '@/hooks/useT';
import { Icon } from '../../../components/ui/Icon';
import { ShieldCheck } from 'lucide-react-native';

const TAB_BAR_HEIGHT = 80;

export default function IdentityScreen() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const activeDid = useAuthStore((s) => s.activeDid) || 'did:idif:local-user';
  const state = useIdifState();

  const [sheetVisible, setSheetVisible] = useState(false);

  // Find latest valid KYC attestation for current user
  const userAttestations = state.kyc
    .filter((k) => k.to === activeDid)
    .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  const activeAttestation = userAttestations[0];

  return (
    <SafeAreaView className="flex-1 bg-[#14110C]">
      <StatusBar barStyle="light-content" />
      <Header title={t('identity.title', 'Identity Verification')} showBack />

      <ScrollView
        className="flex-1 px-4 py-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 16 }}
      >
        <KycStatusBlock attestation={activeAttestation} />

        <TouchableOpacity
          onPress={() => setSheetVisible(true)}
          className="w-full py-3.5 rounded-xl bg-amber-500 active:bg-amber-600 flex-row items-center justify-center gap-2 mb-5"
        >
          <Icon icon={ShieldCheck} size={18} color="#14110C" />
          <Text className="text-[#14110C] font-bold text-sm">
            {activeAttestation
              ? t('identity.updateVerification', 'Update / Upgrade Verification')
              : t('identity.startVerification', 'Start Verification')}
          </Text>
        </TouchableOpacity>

        <Text className="text-white text-base font-bold mb-3 px-1">
          {t('identity.tiersTitle', 'Verification Levels')}
        </Text>
        <UnlockList />

        <KycFacts />

        <PrivacyNote />
      </ScrollView>

      <SimulatedProviderSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
      />
    </SafeAreaView>
  );
}
