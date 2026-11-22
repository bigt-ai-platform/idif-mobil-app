import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Copy, Fingerprint } from 'lucide-react-native';

export interface FingerprintFieldProps {
  value: string;
  onCopy: () => void;
}

export function FingerprintField({ value, onCopy }: FingerprintFieldProps): React.JSX.Element {
  const shortened = value.length > 20 ? `${value.slice(0, 22)}...${value.slice(-9)}` : value;

  return (
    <View style={{ width: '100%', backgroundColor: '#1E1B16', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 2, marginBottom: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Fingerprint size={16} color="#FFBB39" />
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_700Bold', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Merkle Root File Hash</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(97,222,151,0.15)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#61DE97' }} />
          <Text style={{ color: '#61DE97', fontFamily: 'Inter_600SemiBold', fontSize: 10 }}>Enclave Pre-Validated</Text>
        </View>
      </View>
      
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#110E09', padding: 8, borderRadius: 8 }}>
        <View style={{ flex: 1, flexDirection: 'column' }}>
          <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 10, textTransform: 'uppercase' }}>SHA-256 Digest</Text>
          <Text style={{ color: '#FFBB39', fontFamily: 'Inter_700Bold', fontSize: 14 }} numberOfLines={1}>
            {shortened}
          </Text>
        </View>
        <Pressable
          onPress={onCopy}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            height: 40,
            paddingHorizontal: 12,
            backgroundColor: pressed ? '#38342E' : '#231F1A',
            borderRadius: 8,
          })}
        >
          <Copy size={16} color="#FFBB39" />
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>Copy</Text>
        </Pressable>
      </View>
    </View>
  );
}
