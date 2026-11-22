import React from 'react';
import { View, Text } from 'react-native';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { Check, Lock, EyeOff } from 'lucide-react-native';

export function KycFacts() {
  const { t } = useT();

  const facts = [
    {
      icon: EyeOff,
      title: t('identity.fact1Title', 'Zero Personal Data Stored'),
      desc: t('identity.fact1Desc', 'Neither your name, passport photo, nor address are stored on-chain or on IDIF servers.'),
    },
    {
      icon: Lock,
      title: t('identity.fact2Title', 'Cryptographic Attestation'),
      desc: t('identity.fact2Desc', 'Only an unforgeable cryptographic signature is anchored to your DID.'),
    },
    {
      icon: Check,
      title: t('identity.fact3Title', 'Regulatory Compliance'),
      desc: t('identity.fact3Desc', 'Proves compliance with financial regulations without leaking your private identity.'),
    },
  ];

  return (
    <View className="p-4 rounded-2xl bg-[#25211B] border border-[#35302A] mb-4">
      <Text className="text-white text-sm font-bold mb-3">
        {t('identity.factsTitle', 'How IDIF Verification Works')}
      </Text>
      <View className="gap-3">
        {facts.map((fact, idx) => (
          <View key={idx} className="flex-row items-start gap-3">
            <View className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 items-center justify-center mt-0.5">
              <Icon icon={fact.icon} size={15} color="#E0A01B" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-xs font-semibold">{fact.title}</Text>
              <Text className="text-[#A39B8F] text-[11px] mt-0.5 leading-4">{fact.desc}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
