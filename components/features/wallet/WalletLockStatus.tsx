import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'expo-router';

export function WalletLockStatus() {
  const router = useRouter();
  const walletLocked = useAuthStore((s) => s.walletLocked);
  const lockWallet = useAuthStore((s) => s.lockWallet);

  return (
    <View className="flex-row items-center justify-between py-2 px-3.5 rounded-xl bg-surface/50 border border-border/50 mb-4">
      <View className="flex-row items-center">
        <View
          className={`w-2 h-2 rounded-full mr-2.5 ${
            walletLocked ? 'bg-red-500' : 'bg-emerald-400'
          }`}
        />
        <Text className="text-xs text-text font-medium">
          {walletLocked ? 'Wallet is locked' : 'Wallet security active'}
        </Text>
      </View>

      {walletLocked ? (
        <Pressable
          onPress={() => router.push('/wallet-locked' as any)}
          hitSlop={8}
          className="px-2.5 py-1 rounded-md bg-primary/20 border border-primary/40 active:opacity-80"
        >
          <Text className="text-xs text-primary font-semibold">Unlock</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => lockWallet()}
          hitSlop={8}
          className="px-2.5 py-1 rounded-md bg-surface-variant border border-border/60 active:opacity-80"
        >
          <Text className="text-xs text-muted font-medium">Lock</Text>
        </Pressable>
      )}
    </View>
  );
}
