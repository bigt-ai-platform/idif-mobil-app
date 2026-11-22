/**
 * components/features/account/DeleteExplainer.tsx
 * Explains what is deleted locally and what remains permanent on-chain.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { useT } from '@/hooks/useT';

export function DeleteExplainer() {
  const { t } = useT();

  return (
    <View className="gap-4 my-4">
      {/* What we delete */}
      <View className="p-4 rounded-2xl bg-stone-900 border border-stone-800">
        <Text className="text-white text-base font-semibold mb-2">
          {t('account.whatWeDelete', 'What we delete')}
        </Text>
        <Text className="text-stone-300 text-sm leading-5">
          {t(
            'account.whatWeDeleteBody',
            'Profile, handle, avatar, skills, local data, chat history, drafts, Drive mirror link, identity verification link, blocked and follow lists, and all active sessions.'
          )}
        </Text>
      </View>

      {/* What stays on blockchain */}
      <View className="p-4 rounded-2xl bg-stone-900 border-l-4 border-l-amber-500 border border-stone-800">
        <Text className="text-amber-400 text-base font-semibold mb-2">
          {t('account.whatStays', 'What stays on the blockchain')}
        </Text>
        <Text className="text-stone-300 text-sm leading-5">
          {t(
            'account.whatStaysBody',
            "Records you already anchored (certificates, pledges) cannot be erased. They are linked to a pseudonymous ID. IDIF will no longer show them in the app."
          )}
        </Text>
      </View>
    </View>
  );
}
