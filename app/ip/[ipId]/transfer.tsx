import React from 'react';
import { ScrollView, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Header } from '@/components/ui/Header';
import { TransferForm } from '@/components/features/licensing/TransferForm';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';

export default function TransferRightsScreen() {
  const { ipId } = useLocalSearchParams<{ ipId: string }>();
  const router = useRouter();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);

  const asset = state.ipAssets.find((a) => a.ipId === ipId) ?? {
    ipId: ipId || '',
    title: 'Intellectual Property Asset',
    kind: 'patent',
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header title="Transfer rights" onBack={() => router.back()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      >
        <TransferForm
          ipId={ipId || ''}
          ipTitle={asset.title}
          ipKind={asset.kind}
          currentDid={activeDid}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
