import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { AlertTriangle, ArrowRight } from 'lucide-react-native';

interface RenewBannerProps {
  planName: string;
  onRenew: () => void;
}

export function RenewBanner({ planName, onRenew }: RenewBannerProps) {
  const { t } = useT();

  return (
    <View className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 mb-4 flex-row items-center justify-between">
      <View className="flex-row items-center gap-2.5 flex-1 pr-2">
        <Icon icon={AlertTriangle} size={18} color="#E0A01B" />
        <View className="flex-1">
          <Text className="text-white text-xs font-bold">
            {t('billing.planExpiredTitle', 'Plan Expired')}
          </Text>
          <Text className="text-[#D3CBBF] text-[11px]" numberOfLines={1}>
            {t('billing.planExpiredDesc', `Your ${planName} plan has ended.`, { tier: planName })}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={onRenew}
        className="flex-row items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 active:bg-amber-600"
      >
        <Text className="text-[#14110C] text-xs font-bold">
          {t('billing.renew', 'Renew')}
        </Text>
        <Icon icon={ArrowRight} size={12} color="#14110C" />
      </TouchableOpacity>
    </View>
  );
}
