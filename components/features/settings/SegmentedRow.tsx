import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Icon } from '../../ui/Icon';

interface SegmentOption {
  label: string;
  value: string;
}

interface SegmentedRowProps {
  icon?: any;
  label: string;
  options: SegmentOption[];
  value: string;
  onValueChange: (val: string) => void;
}

export function SegmentedRow({
  icon: IconComponent,
  label,
  options,
  value,
  onValueChange,
}: SegmentedRowProps) {
  return (
    <View className="flex-row items-center justify-between p-4 min-h-[56px]">
      <View className="flex-row items-center gap-3 flex-1 pr-3">
        {IconComponent && (
          <Icon icon={IconComponent} size={18} color="#E0A01B" />
        )}
        <Text className="text-white text-sm font-medium">{label}</Text>
      </View>

      <View className="flex-row bg-[#1D1A16] p-1 rounded-xl border border-[#35302A]">
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => onValueChange(opt.value)}
              className={`px-3 py-1 rounded-lg ${selected ? 'bg-amber-500' : ''}`}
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
