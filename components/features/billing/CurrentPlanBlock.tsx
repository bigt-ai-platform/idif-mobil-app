import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import type { Entitlements } from '@/utils/entitlements';
import { Zap } from 'lucide-react-native';
import { PLAN_PURCHASE_MODE } from '@/constants/config';

interface CurrentPlanBlockProps {
  entitlements: Entitlements;
  onManage?: () => void;
}

export function CurrentPlanBlock({ entitlements, onManage }: CurrentPlanBlockProps) {
  const { plan, isActive, periodEnd } = entitlements;

  const formattedEnd = periodEnd
    ? new Date(periodEnd).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const showManage = PLAN_PURCHASE_MODE !== 'none' && onManage;

  return (
    <View className="p-4 rounded-2xl bg-surface border border-border mb-5">
      <View className="flex-row items-center justify-between mb-1.5">
        <Text className="text-xs uppercase tracking-wider text-muted font-medium"><T k="auto.ec5cfba8f0">{"Current plan"}</T></Text>
        {showManage && (
          <Pressable onPress={onManage} hitSlop={6}>
            <Text className="text-xs text-primary font-semibold"><T k="auto.bf58d17e56">{"Manage"}</T></Text>
          </Pressable>
        )}
      </View>

      <View className="flex-row items-center justify-between mt-1">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="w-10 h-10 rounded-xl bg-primary/15 items-center justify-center mr-3">
            <Zap size={20} color="#E0A01B" />
          </View>
          <View className="flex-1">
            <Text className="text-xl font-semibold text-text">{plan.name}</Text>
            <Text className="text-xs text-muted mt-0.5">
              {isActive && periodEnd
                ? `Active until ${formattedEnd}`
                : 'Free tier · 5 GB storage'}
            </Text>
          </View>
        </View>

        {isActive && (
          <View className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
            <Text className="text-[11px] text-emerald-400 font-semibold"><T k="collaboration.active">{"Active"}</T></Text>
          </View>
        )}
      </View>
    </View>
  );
}
