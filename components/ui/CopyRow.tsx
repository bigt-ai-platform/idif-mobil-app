import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, Check } from 'lucide-react-native';
import { shortenHash } from '@/utils/format';
import { Icon } from './Icon';

export interface CopyRowProps {
  label: string;
  value: string;
  truncateLength?: number;
}

export function CopyRow({
  label,
  value,
  truncateLength = 6,
}: CopyRowProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const display = truncateLength ? shortenHash(value, truncateLength) : value;

  return (
    <View className="flex-row items-center justify-between py-2 border-b border-stone-800/80">
      <Text className="text-sm text-stone-400 font-medium">{label}</Text>
      <TouchableOpacity
        onPress={handleCopy}
        className="flex-row items-center gap-1.5 min-h-[44px] px-2 rounded-lg bg-stone-900/60 border border-stone-800"
        accessibilityRole="button"
        accessibilityLabel={`Copy ${label}`}
      >
        <Text className="text-xs font-mono text-stone-300">{display}</Text>
        {copied ? (
          <Icon icon={Check} size={14} color="#3DBE7A" />
        ) : (
          <Icon icon={Copy} size={14} color="#A39B8F" />
        )}
      </TouchableOpacity>
    </View>
  );
}
