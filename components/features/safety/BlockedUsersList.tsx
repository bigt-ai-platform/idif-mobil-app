/**
 * components/features/safety/BlockedUsersList.tsx
 * Lists all blocked user DIDs with an action to unblock them.
 */

import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { UserX, Shield } from 'lucide-react-native';
import { useT } from '@/hooks/useT';
import { useToast } from '@/hooks/useToast';
import { useBlockedStore } from '@/store/blockedStore';
import { chainService } from '@/services/chainService';
import { isBackendLive } from '@/services/backend/config';
import { isValidDidKey } from '@/services/backend/did';

export function BlockedUsersList() {
  const { t } = useT();
  const toast = useToast();
  const { blockedDids, unblock } = useBlockedStore();

  async function handleUnblock(did: string) {
    unblock(did);
    if (isBackendLive && isValidDidKey(did)) {
      try {
        await chainService.anchor('unblock', { targetDid: did }, { to: did });
      } catch (error) {
        useBlockedStore.getState().block(did);
        toast.show(
          error instanceof Error && error.message === 'WALLET_LOCKED'
            ? 'Unlock your wallet to unblock on-chain.'
            : 'Could not record the unblock on-chain.',
          'error',
        );
      }
    }
  }

  if (blockedDids.length === 0) {
    return (
      <View className="py-12 items-center justify-center px-6">
        <View className="w-14 h-14 rounded-full bg-stone-900 border border-stone-800 items-center justify-center mb-4">
          <Shield size={24} color="#A8A29E" />
        </View>
        <Text className="text-stone-400 text-sm text-center">
          {t('block.noBlockedUsers', "You haven't blocked anyone.")}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={blockedDids}
      keyExtractor={(item) => item}
      contentContainerStyle={{ paddingVertical: 12 }}
      renderItem={({ item }) => (
        <View className="flex-row items-center justify-between p-4 mb-2 bg-stone-900 border border-stone-800 rounded-xl">
          <View className="flex-row items-center gap-3 flex-1 mr-3">
            <View className="w-9 h-9 rounded-full bg-stone-800 items-center justify-center">
              <UserX size={16} color="#A8A29E" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-sm font-medium" numberOfLines={1}>
                {item}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => void handleUnblock(item)}
            className="px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-700 active:bg-stone-700"
            accessibilityRole="button"
          >
            <Text className="text-amber-400 text-xs font-semibold">
              {t('block.unblock', 'Unblock')}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    />
  );
}
