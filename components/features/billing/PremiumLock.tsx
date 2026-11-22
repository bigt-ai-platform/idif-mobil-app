import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { Lock } from 'lucide-react-native';
import { PLAN_PURCHASE_MODE } from '@/constants/config';

interface PremiumLockProps {
  featureName?: string;
  requiredTier?: string;
  onSeePlans?: () => void;
}

export function PremiumLock({ featureName, requiredTier, onSeePlans }: PremiumLockProps) {
  const { t } = useT();
  const router = useRouter();

  const handleSeePlans = () => {
    if (onSeePlans) {
      onSeePlans();
    } else {
      router.push('/(tabs)/profile/billing' as any);
    }
  };

  const isReadOnly = PLAN_PURCHASE_MODE === 'none';

  return (
    <View className="p-6 rounded-2xl bg-[#25211B] border border-amber-500/30 items-center justify-center my-4">
      <View className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-3">
        <Icon icon={Lock} size={26} color="#E0A01B" />
      </View>

      <Text className="text-white text-base font-bold text-center mb-1">
        {isReadOnly
          ? t('billing9.featureUnavailable', "This feature isn't available on your plan.")
          : featureName
          ? t('billing.featureLocked', `"${featureName}" requires a subscription`, { feature: featureName })
          : t('billing.needsActivePlan', 'Active Plan Required')}
      </Text>

      <Text className="text-[#A39B8F] text-xs text-center mb-4 px-2">
        {isReadOnly
          ? requiredTier
            ? t('billing.tierRequiredNotice', `Requires ${requiredTier} tier.`, { tier: requiredTier })
            : ''
          : requiredTier
          ? t('billing.tierRequiredNotice', `Upgrade to ${requiredTier} or higher to access this feature.`, { tier: requiredTier })
          : t('billing.upgradeToAccess', 'Upgrade your account plan to unlock this and many more premium features.')}
      </Text>

      {!isReadOnly && (
        <TouchableOpacity
          onPress={handleSeePlans}
          className="px-5 py-2.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
        >
          <Text className="text-[#14110C] font-bold text-xs uppercase tracking-wider">
            {t('billing.seePlans', 'View Plans & Pricing')}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
