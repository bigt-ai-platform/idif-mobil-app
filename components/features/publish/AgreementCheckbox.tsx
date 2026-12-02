import { T } from '@/components/ui/T';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

export interface AgreementCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  error?: string;
}

export function AgreementCheckbox({ checked, onToggle, error }: AgreementCheckboxProps): React.JSX.Element {
  return (
    <View style={{ width: '100%', backgroundColor: '#231F1A', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 1, marginBottom: 24, gap: 8 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel="I confirm I own this work and understand the record cannot be deleted"
        onPress={onToggle}
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
        }}
      >
        <View style={{ marginTop: 2 }}>
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 4,
              backgroundColor: checked ? '#FFBB39' : '#110E09',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: checked ? 0 : 1,
              borderColor: error && !checked ? '#FFB4AB' : 'transparent',
            }}
          >
            {checked ? <Check size={14} color="#432C00" strokeWidth={3} /> : null}
          </View>
        </View>
        <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, flex: 1 }}>
          I confirm that I am the sole inventor / authorized owner of this intellectual property, and understand that once written to the immutable ledger, this cryptographic timestamp <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold' }}><T k="auto.b831da3925">{"cannot be altered or deleted"}</T></Text>.
        </Text>
      </Pressable>
      {error ? <Text style={{ color: '#FFB4AB', fontFamily: 'Inter_400Regular', fontSize: 12, paddingLeft: 32 }}>{error}</Text> : null}
    </View>
  );
}
