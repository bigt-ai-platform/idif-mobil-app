import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

interface WalletActionsProps {
  onRequestPayment: () => void;
}

export function WalletActions({ onRequestPayment }: WalletActionsProps) {
  const router = useRouter();

  return (
    <View className="flex-row items-center gap-3 mb-5">
      <Pressable
        onPress={() => router.push('/wallet-keys' as never)}
        className="flex-1 py-3.5 px-4 rounded-xl bg-primary active:opacity-85 items-center justify-center shadow-sm"
      >
        <Text className="text-sm font-semibold text-[#14110C]">Manage Keys</Text>
      </Pressable>

      <Pressable
        onPress={onRequestPayment}
        className="flex-1 py-3.5 px-4 rounded-xl bg-surface border border-border/80 active:opacity-85 items-center justify-center"
      >
        <Text className="text-sm font-semibold text-text">Request Payment</Text>
      </Pressable>
    </View>
  );
}
