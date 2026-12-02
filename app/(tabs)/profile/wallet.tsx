import { T } from '@/components/ui/T';
import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, StatusBar, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Header } from '@/components/ui/Header';
import {
  BalanceBlock,
  WalletLockStatus,
  WalletActions,
  TokenList,
  ActivityFilters,
  ActivityRow,
  RequestPaymentSheet,
  type ActivityFilterKey,
} from '@/components/features/wallet';
import {
  walletReadService,
  type WalletBalances,
} from '@/services/walletReadService';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';

const PAGE_SIZE = 20;

export default function WalletScreen() {
  const router = useRouter();
  const state = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const walletAddress = useWalletStore((s) => s.address);
  const hasWalletFile = useWalletStore((s) => s.hasWallet);
  const passwordProtected = useWalletStore((s) => s.passwordProtected);
  const keyCount = useWalletStore((s) => s.keyCount);
  const unlockedWallet = useWalletStore((s) => s.wallet);

  const [balances, setBalances] = useState<WalletBalances>({
    availableBig: 0,
    availableUsd: 0,
    balanceKnown: false,
    l0Big: 0,
    l1Big: 0,
    l0Known: false,
    l1Known: false,
    projectTokens: [],
  });
  const [filter, setFilter] = useState<ActivityFilterKey>('all');
  const [displayLimit, setDisplayLimit] = useState(PAGE_SIZE);
  const [requestSheetVisible, setRequestSheetVisible] = useState(false);

  useEffect(() => {
    walletReadService.getBalances(activeDid).then(setBalances);
  }, [activeDid, state.pledges, unlockedWallet]);

  // Filter activities for this persona
  const myActivities = useMemo(() => {
    return state.walletActivity.filter((a) => a.forDid === activeDid);
  }, [state.walletActivity, activeDid]);

  const filteredActivities = useMemo(() => {
    switch (filter) {
      case 'received':
        return myActivities.filter((a) => a.sign === '+');
      case 'sent':
        return myActivities.filter((a) => a.sign === '-');
      case 'plans':
        return myActivities.filter((a) => a.type === 'subscription');
      case 'all':
      default:
        return myActivities;
    }
  }, [myActivities, filter]);

  const visibleActivities = filteredActivities.slice(0, displayLimit);
  const hasMore = filteredActivities.length > displayLimit;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar barStyle="light-content" backgroundColor="#14110C" />
      <Header title="Wallet" onBack={() => router.back()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 60 }}
      >
        {/* Available Balance Hero Card */}
        <BalanceBlock
          amountBig={balances.balanceKnown ? balances.availableBig : null}
          amountUsd={balances.balanceKnown ? balances.availableUsd : null}
        />

        <Text className="text-center text-stone-500 text-xs mb-3"><T k="auto.02d1c4432f">{"IDIF does not hold your funds."}</T></Text>

        <View className="mb-5 p-4 rounded-2xl bg-surface/60 border border-border/60 gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-muted uppercase tracking-wider">
              <T k="wallet.l0Balance">{"L0 balance"}</T>
            </Text>
            <Text className="text-sm text-text font-semibold">
              {balances.l0Known ? `${balances.l0Big.toLocaleString()} BIG` : '—'}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-muted uppercase tracking-wider">
              <T k="wallet.l1OrderBalance">{"L1 order balance"}</T>
            </Text>
            <Text className="text-sm text-text font-semibold">
              {balances.l1Known ? `${balances.l1Big.toLocaleString()} BIG` : '—'}
            </Text>
          </View>
        </View>

        {/* Minimal Security Status */}
        <WalletLockStatus />

        {/* Wallet file */}
        <Pressable
          onPress={() => router.push('/wallet-keys' as never)}
          className="mb-5 p-4 rounded-2xl bg-surface/60 border border-border/60 active:opacity-85"
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-muted uppercase tracking-wider"><T k="auto.b6bcfdd0d1">{"Wallet File"}</T></Text>
            <Text className="text-xs text-primary font-semibold"><T k="auto.bf58d17e56">{"Manage"}</T></Text>
          </View>
          <Text className="mt-2 text-sm text-text font-mono" numberOfLines={1}>
            {hasWalletFile && walletAddress
              ? walletAddress
              : 'No wallet file on this device yet'}
          </Text>
          <Text className="mt-1 text-[11px] text-stone-500">
            {hasWalletFile
              ? `${keyCount} key${keyCount === 1 ? '' : 's'} · ${passwordProtected ? 'password-protected' : 'secured by your device PIN / biometrics'}`
              : 'Create or import a full wallet file'}
          </Text>
        </Pressable>

        {/* Quick Action Buttons */}
        <WalletActions onRequestPayment={() => setRequestSheetVisible(true)} />

        {/* Project Tokens Portfolio */}
        <TokenList tokens={balances.projectTokens} />

        {/* Activity & Transactions */}
        <View className="mt-1">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className="text-xs font-semibold text-muted uppercase tracking-wider"><T k="auto.8aebf36d41">{"Recent Activity"}</T></Text>
            {filteredActivities.length > 0 && (
              <View className="px-2 py-0.5 rounded-full bg-surface-variant border border-border/50">
                <Text className="text-[11px] text-muted font-medium">
                  {filteredActivities.length} {filteredActivities.length === 1 ? 'item' : 'items'}
                </Text>
              </View>
            )}
          </View>

          <ActivityFilters activeFilter={filter} onChangeFilter={setFilter} />

          {filteredActivities.length === 0 ? (
            <View className="p-6 rounded-2xl bg-surface/40 border border-border/40 items-center">
              <Text className="text-sm font-medium text-text mb-1"><T k="auto.d60c045dd2">{"No transactions found"}</T></Text>
              <Text className="text-xs text-muted text-center"><T k="auto.8ef94aa701">{"Transactions in this category will appear here."}</T></Text>
            </View>
          ) : (
            <View className="bg-surface/60 border border-border/60 rounded-2xl overflow-hidden">
              {visibleActivities.map((item, idx) => (
                <ActivityRow
                  key={item.id || idx}
                  item={item}
                  last={idx === visibleActivities.length - 1}
                />
              ))}
            </View>
          )}

          {hasMore && (
            <Pressable
              onPress={() => setDisplayLimit((p) => p + PAGE_SIZE)}
              className="mt-3.5 py-3 items-center justify-center rounded-xl bg-surface/50 border border-border/50 active:opacity-80"
            >
              <Text className="text-xs text-primary font-semibold">
                Show More ({filteredActivities.length - displayLimit} remaining)
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <RequestPaymentSheet
        visible={requestSheetVisible}
        onClose={() => setRequestSheetVisible(false)}
      />
    </SafeAreaView>
  );
}
