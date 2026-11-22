import React from 'react';
import { Text, View } from 'react-native';
import { Icon } from './Icon';
import type { ChainStatus } from '@/types/records';

const labels: Record<ChainStatus, string> = { confirmed: 'Confirmed', pending: 'Pending', rejected: 'Rejected' };
const icons: Record<ChainStatus, string> = { confirmed: 'badge-check', pending: 'history', rejected: 'circle-help' };

export function ChainStatusBadge({ status, size }: { status: ChainStatus; size?: 'sm' | 'md' | 'lg' | string }) {
  const isSm = size === 'sm';
  return <View className={`flex-row items-center gap-1 rounded-full border border-outline-variant ${isSm ? 'px-2 py-0.5' : 'px-2.5 py-1'}`}>
    <Icon name={icons[status]} size={isSm ? 12 : 14} color={status === 'confirmed' ? '#3DBE7A' : status === 'pending' ? '#E0A01B' : '#E0414B'} />
    <Text className={`${isSm ? 'text-[10px]' : 'text-xs'} font-semibold text-text`}>{labels[status]}</Text>
  </View>;
}
