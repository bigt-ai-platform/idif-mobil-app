import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { walletService } from '@/services/walletService';
import { useToast } from '@/hooks/useToast';

interface WalletActionsProps {
  onRequestPayment: () => void;
}

export function WalletActions({ onRequestPayment }: WalletActionsProps) {
  const toast = useToast();

  async function handleOpenWallet() {
    try {
      await walletService.openWallet({
        address: 'did:idif:user',
        token: 'BIG',
        amount: 0,
        memo: 'Open external wallet',
      });
      toast.show('External wallet opened', 'info');
    } catch {
      toast.show('Unable to launch external wallet application', 'error');
    }
  }

  return (
    <View className="flex-row items-center gap-3 mb-5">
      <Pressable
        onPress={handleOpenWallet}
        className="flex-1 py-3.5 px-4 rounded-xl bg-primary active:opacity-85 items-center justify-center shadow-sm"
      >
        <Text className="text-sm font-semibold text-[#14110C]">
          Open Wallet
        </Text>
      </Pressable>

      <Pressable
        onPress={onRequestPayment}
        className="flex-1 py-3.5 px-4 rounded-xl bg-surface border border-border/80 active:opacity-85 items-center justify-center"
      >
        <Text className="text-sm font-semibold text-text">
          Request Payment
        </Text>
      </Pressable>
    </View>
  );
}
