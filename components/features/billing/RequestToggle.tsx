import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';

interface RequestToggleProps {
  value: 'received' | 'sent';
  onChange: (value: 'received' | 'sent') => void;
}

export function RequestToggle({ value, onChange }: RequestToggleProps) {
  const { t } = useT();

  return (
    <View className="flex-row bg-[#1D1A16] p-1 rounded-xl mb-4 border border-[#35302A]">
      <TouchableOpacity
        onPress={() => onChange?.('received')}
        activeOpacity={0.7}
        className={`flex-1 py-2 items-center rounded-lg ${
          value === 'received' ? 'bg-[#25211B]' : ''
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            value === 'received' ? 'text-primary' : 'text-[#A39B8F]'
          }`}
        >
          {t('billing.requestsReceived', 'Received')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onChange?.('sent')}
        activeOpacity={0.7}
        className={`flex-1 py-2 items-center rounded-lg ${
          value === 'sent' ? 'bg-[#25211B]' : ''
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            value === 'sent' ? 'text-primary' : 'text-[#A39B8F]'
          }`}
        >
          {t('billing.requestsSent', 'Sent')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
