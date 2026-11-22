import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { ShieldAlert } from 'lucide-react-native';

interface KycLockProps {
  requiredTier?: 'basic' | 'accredited';
  reason?: string;
  onVerify?: () => void;
}

export function KycLock({ requiredTier = 'basic', reason, onVerify }: KycLockProps) {
  const { t } = useT();
  const router = useRouter();

  const handleVerify = () => {
    if (onVerify) {
      onVerify();
    } else {
      router.push('/(tabs)/profile/identity' as any);
    }
  };

  return (
    <View className="p-6 rounded-2xl bg-[#25211B] border border-amber-500/30 items-center justify-center my-4">
      <View className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 items-center justify-center mb-3">
        <Icon icon={ShieldAlert} size={26} color="#E0A01B" />
      </View>

      <Text className="text-white text-base font-bold text-center mb-1">
        {t('identity.kycRequiredTitle', 'Identity Verification Required')}
      </Text>

      <Text className="text-[#A39B8F] text-xs text-center mb-4 px-2">
        {reason ||
          (requiredTier === 'accredited'
            ? t('identity.accreditedRequiredDesc', 'Accredited investor verification is required to participate in equity crowdfunding.')
            : t('identity.basicRequiredDesc', 'Identity verification is required to create campaigns and receive payouts.'))}
      </Text>

      <TouchableOpacity
        onPress={handleVerify}
        className="px-5 py-2.5 rounded-xl bg-amber-500 active:bg-amber-600 items-center justify-center"
      >
        <Text className="text-[#14110C] font-bold text-xs uppercase tracking-wider">
          {t('identity.verifyNow', 'Verify Identity')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
