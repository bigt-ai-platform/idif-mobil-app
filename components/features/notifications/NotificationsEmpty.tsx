import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import { BellOff } from 'lucide-react-native';

export function NotificationsEmpty() {
  return (
    <View className="py-20 items-center px-4">
      <View className="w-12 h-12 rounded-2xl bg-surface border border-border items-center justify-center mb-3">
        <BellOff size={24} color="#A39B8F" />
      </View>
      <Text className="text-base font-semibold text-text text-center"><T k="auto.65a724ff8f">{"You're all caught up"}</T></Text>
      <Text className="text-sm text-muted text-center mt-1 max-w-[260px]"><T k="auto.e9c3e1a7c7">{"Invitations, milestone updates, and ledger transactions will appear here."}</T></Text>
    </View>
  );
}
