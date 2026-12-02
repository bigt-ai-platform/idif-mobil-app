import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface BalanceBlockProps {
  amountBig: number | null;
  amountUsd: number | null;
}

export function BalanceBlock({ amountBig, amountUsd }: BalanceBlockProps) {
  const known = amountBig !== null && amountUsd !== null;
  return (
    <LinearGradient
      colors={['#231E17', '#17130E']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      className="p-5 rounded-2xl border border-border/80 mb-3"
    >
      {/* Top Header */}
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[11px] uppercase tracking-wider text-muted font-semibold"><T k="auto.396a220e3e">{"Available Balance"}</T></Text>
        <View className="flex-row items-center bg-surface/70 border border-border/50 px-2 py-0.5 rounded-full">
          <View className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5" />
          <Text className="text-[10px] text-muted font-medium">
            {known ? 'On-chain' : 'Companion wallet'}
          </Text>
        </View>
      </View>

      {/* Main Balance Display */}
      <View className="flex-row items-baseline mt-1">
        <Text className="text-3xl font-bold text-text tracking-tight mr-2">
          {known ? amountBig.toLocaleString() : '—'}
        </Text>
        <View className="bg-primary/20 border border-primary/30 px-2 py-0.5 rounded-md">
          <Text className="text-xs font-bold text-primary tracking-wide"><T k="auto.dc01deceac">{"BIG"}</T></Text>
        </View>
      </View>

      {/* USD Equivalent and Conversion Rate */}
      <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-border/30">
        <Text className="text-xs text-muted font-medium">
          {known ? `≈ $${amountUsd.toLocaleString()} USD` : 'Open your wallet to see funds'}
        </Text>
        {known ? (
          <Text className="text-[11px] text-muted/70"><T k="auto.8d0aa9969a">{"1 BIG ≈ $0.50"}</T></Text>
        ) : null}
      </View>
    </LinearGradient>
  );
}
