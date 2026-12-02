import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';

export interface StorageMeterProps {
  usedBytes: number;
  totalBytes: number;
}

function formatBytes(bytes: number, decimals = 1) {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function StorageMeter({ usedBytes, totalBytes }: StorageMeterProps): React.JSX.Element {
  const percentage = Math.min(100, Math.max(0, (usedBytes / totalBytes) * 100));
  const freeBytes = Math.max(0, totalBytes - usedBytes);
  
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15, color: '#E9E1D8' }}><T k="auto.553139ad6e">{"IDIF Decentralized Vault"}</T></Text>
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 12, color: '#9D8F7A' }}>
            {formatBytes(freeBytes)} remaining of {formatBytes(totalBytes)}
          </Text>
        </View>
        <View style={{ backgroundColor: 'rgba(255,187,57,0.12)', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,187,57,0.25)' }}>
          <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: '#FFBB39' }}>
            {percentage < 0.1 ? '<0.1%' : `${percentage.toFixed(1)}%`}
          </Text>
        </View>
      </View>
      
      <View style={{ height: 10, backgroundColor: '#28231C', borderRadius: 5, overflow: 'hidden', flexDirection: 'row', padding: 1 }}>
        <View style={{ width: `${Math.max(percentage, 2)}%`, height: '100%', backgroundColor: '#FFBB39', borderRadius: 4 }} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
        <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: '#D5C4AE' }}>
          Used: <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold' }}>{formatBytes(usedBytes)}</Text>
        </Text>
        <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: '#9D8F7A' }}>
          Quota: {formatBytes(totalBytes)}
        </Text>
      </View>
    </View>
  );
}
