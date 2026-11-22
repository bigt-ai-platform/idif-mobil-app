import React from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { Copy } from 'lucide-react-native';

export interface QRCardProps {
  title: string;
  value: string;
  subtitle?: string;
  note?: string;
}

export function QRCard({ title, value, subtitle, note }: QRCardProps): React.JSX.Element {
  const copyValue = async () => {
    await Clipboard.setStringAsync(value);
    Alert.alert('Copied', 'Value copied to clipboard.');
  };

  return (
    <View className="p-4 rounded-card bg-surface-container border border-border items-center">
      <Text className="font-display text-base font-semibold text-text text-center">
        {title}
      </Text>
      {subtitle ? (
        <Text className="text-caption text-muted text-center mt-0.5 mb-3">
          {subtitle}
        </Text>
      ) : (
        <View className="mb-3" />
      )}

      <View className="p-3 bg-white rounded-xl shadow-md">
        <QRCode value={value} size={150} backgroundColor="#FFFFFF" />
      </View>

      <Pressable
        onPress={copyValue}
        className="mt-3 flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high border border-border active:opacity-75"
      >
        <Text className="text-xs font-mono text-primary truncate max-w-[200px]">
          {value}
        </Text>
        <Copy size={13} color="#FFBB39" />
      </Pressable>

      {note ? (
        <Text className="text-[11px] text-muted text-center mt-2 leading-4">
          {note}
        </Text>
      ) : null}
    </View>
  );
}
