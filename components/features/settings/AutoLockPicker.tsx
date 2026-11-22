import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';
import { Icon } from '../../ui/Icon';
import { Clock } from 'lucide-react-native';

interface AutoLockPickerProps {
  value: number;
  onChange: (value: number) => void;
}

export function AutoLockPicker({ value, onChange }: AutoLockPickerProps) {
  const { t } = useT();

  const options = [
    { label: t('settings.lockImmediate', 'Immediately'), value: 0 },
    { label: '1m', value: 1 },
    { label: '5m', value: 5 },
    { label: '15m', value: 15 },
    { label: t('settings.lockNever', 'Never'), value: -1 },
  ];

  return (
    <View className="p-4 border-t border-[#35302A]">
      <View className="flex-row items-center gap-3 mb-2.5">
        <Icon icon={Clock} size={18} color="#E0A01B" />
        <Text className="text-white text-sm font-medium">
          {t('settings.autoLock', 'Auto-Lock Timeout')}
        </Text>
      </View>

      <View className="flex-row bg-[#1D1A16] p-1 rounded-xl border border-[#35302A]">
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => onChange(opt.value)}
              className={`flex-1 py-1.5 rounded-lg items-center ${
                selected ? 'bg-amber-500' : ''
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  selected ? 'text-[#14110C]' : 'text-[#A39B8F]'
                }`}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
