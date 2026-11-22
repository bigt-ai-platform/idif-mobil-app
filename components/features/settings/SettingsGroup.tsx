import React from 'react';
import { View, Text } from 'react-native';

interface SettingsGroupProps {
  title?: string;
  children: React.ReactNode;
}

export function SettingsGroup({ title, children }: SettingsGroupProps) {
  return (
    <View className="mb-6">
      {title && (
        <Text className="text-[#A39B8F] text-xs font-semibold uppercase tracking-wider mb-2 px-1">
          {title}
        </Text>
      )}
      <View className="rounded-2xl bg-[#25211B] border border-[#35302A] overflow-hidden divide-y divide-[#35302A]">
        {children}
      </View>
    </View>
  );
}
