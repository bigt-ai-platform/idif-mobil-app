import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useWalletStore } from '@/store/walletStore';

export function WalletLockStatus() {
  const router = useRouter();
  const hasWallet = useWalletStore((s) => s.hasWallet);
  const isUnlocked = useWalletStore((s) => s.isUnlocked);

  const status = !hasWallet ? 'No wallet on this device' : isUnlocked ? 'Wallet unlocked' : 'Wallet is locked';
  const dot = !hasWallet ? 'bg-stone-500' : isUnlocked ? 'bg-emerald-400' : 'bg-amber-400';
  const action = !hasWallet ? 'Set up' : isUnlocked ? 'Manage' : 'Unlock';

  function handlePress() {
    if (!hasWallet) {
      router.push('/wallet-keys' as never);
    } else if (isUnlocked) {
      router.push('/wallet-keys' as never);
    } else {
      router.push('/wallet-locked' as never);
    }
  }

  return (
    <View className="flex-row items-center justify-between py-2 px-3.5 rounded-xl bg-surface/50 border border-border/50 mb-4">
      <View className="flex-row items-center">
        <View className={`w-2 h-2 rounded-full mr-2.5 ${dot}`} />
        <Text className="text-xs text-text font-medium">{status}</Text>
      </View>

      <Pressable
        onPress={handlePress}
        hitSlop={8}
        className="px-2.5 py-1 rounded-md bg-primary/20 border border-primary/40 active:opacity-80"
      >
        <Text className="text-xs text-primary font-semibold">{action}</Text>
      </Pressable>
    </View>
  );
}
