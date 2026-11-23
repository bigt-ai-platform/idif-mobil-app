/**
 * components/features/account/DeletedScreen.tsx
 * Final screen shown after successful account deletion with reference ID.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ShieldAlert } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { useT } from '@/hooks/useT';

interface DeletedScreenProps {
  referenceId: string;
}

export function DeletedScreen({ referenceId }: DeletedScreenProps) {
  const { t } = useT();
  const router = useRouter();

  const handleFinish = () => {
    router.replace('/(onboarding)/welcome');
  };

  return (
    <View className="flex-1 bg-stone-950 items-center justify-center px-6">
      <View className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 items-center justify-center mb-6">
        <CheckCircle2 size={32} color="#10B981" />
      </View>

      <Text className="text-white text-2xl font-bold text-center mb-2">
        {t('account.deletedTitle', 'Account deleted')}
      </Text>

      <Text className="text-stone-400 text-sm text-center leading-6 mb-6">
        {t('account.deletedBody', 'Your account has been permanently deleted.')}
      </Text>

      <View className="w-full bg-stone-900 border border-stone-800 rounded-xl p-3 mb-6 items-center">
        <Text className="text-stone-500 text-xs mb-1 uppercase tracking-wider">
          {t('account.deletedRef', 'Reference')}
        </Text>
        <Text className="text-white font-mono text-base font-semibold select-all">
          {referenceId}
        </Text>
      </View>

      <View className="flex-row items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mb-8">
        <ShieldAlert size={18} color="#FFBB39" />
        <Text className="text-amber-200/90 text-xs flex-1 leading-4">
          {t(
            'account.walletNote',
            'Keep the wallet key on this device if you want to use this wallet ID again.'
          )}
        </Text>
      </View>

      <Button
        label={t('account.goToWelcome', 'Back to welcome')}
        onPress={handleFinish}
        className="w-full"
      />
    </View>
  );
}
