import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Icon } from '../../ui/Icon';
import { ChevronRight } from 'lucide-react-native';

interface SettingsRowProps {
  icon?: any;
  label: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  showChevron?: boolean;
  rightElement?: React.ReactNode;
  testID?: string;
}

export function SettingsRow({
  icon: IconComponent,
  label,
  subtitle,
  value,
  onPress,
  destructive = false,
  showChevron = true,
  rightElement,
  testID,
}: SettingsRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      testID={testID}
      className="flex-row items-center justify-between p-4 min-h-[52px] active:bg-[#1D1A16]"
    >
      <View className="flex-row items-center gap-3 flex-1 pr-2">
        {IconComponent && (
          <Icon
            icon={IconComponent}
            size={18}
            color={destructive ? '#F43F5E' : '#E0A01B'}
          />
        )}
        <View className="flex-1">
          <Text
            className={`text-sm font-medium ${
              destructive ? 'text-rose-400' : 'text-white'
            }`}
            numberOfLines={1}
          >
            {label}
          </Text>
          {subtitle ? (
            <Text className="text-[11px] leading-4 text-[#A39B8F] mt-0.5" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        {value ? (
          <Text className="text-[#A39B8F] text-xs font-mono" numberOfLines={1}>
            {value}
          </Text>
        ) : null}

        {rightElement}

        {showChevron && onPress && !rightElement && (
          <Icon icon={ChevronRight} size={16} color="#7A7265" />
        )}
      </View>
    </TouchableOpacity>
  );
}
