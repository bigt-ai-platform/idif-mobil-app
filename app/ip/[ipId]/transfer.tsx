import { T } from '@/components/ui/T';
import React from 'react';
import { ScrollView, StatusBar, Text, View, Pressable } from 'react-native';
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

  const asset = state.ipAssets.find((a) => a.ipId === ipId);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header title="Transfer rights" onBack={() => router.back()} />

      {!asset ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-white font-bold text-lg mb-2"><T k="auto.855f40bda0">{"Asset not found"}</T></Text>
          <Text className="text-stone-400 text-sm text-center mb-6"><T k="auto.d7e6d99c66">{"This IP record is not in your synced ledger. Refresh the project and try again."}</T></Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            className="bg-amber-500 px-5 py-2.5 rounded-xl min-h-[44px] justify-center"
          >
            <Text className="text-stone-950 font-bold"><T k="auto.e84712fbf4">{"Go back"}</T></Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        >
          <TransferForm
            ipId={asset.ipId}
            ipTitle={asset.title}
            ipKind={asset.kind}
            currentDid={activeDid}
          />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
