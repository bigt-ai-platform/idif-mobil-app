import React from 'react';
import { View, Text, Switch } from 'react-native';
import { Icon } from '../../ui/Icon';

interface SwitchRowProps {
  icon?: any;
  label: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

export function SwitchRow({
  icon: IconComponent,
  label,
  subtitle,
  value,
  onValueChange,
  disabled = false,
}: SwitchRowProps) {
  return (
    <View className="flex-row items-center justify-between p-4 min-h-[56px]">
      <View className="flex-row items-center gap-3 flex-1 pr-3">
        {IconComponent && (
          <Icon icon={IconComponent} size={18} color="#E0A01B" />
        )}
        <View className="flex-1">
          <Text className="text-white text-sm font-medium">{label}</Text>
          {subtitle && (
            <Text className="text-[#A39B8F] text-xs mt-0.5">{subtitle}</Text>
          )}
        </View>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: '#35302A', true: '#E0A01B' }}
        thumbColor={value ? '#FFFFFF' : '#A39B8F'}
      />
    </View>
  );
}
