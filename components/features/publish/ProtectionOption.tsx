import { T } from '@/components/ui/T';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, Image as ImageIcon, FileText, Verified, Key } from 'lucide-react-native';
import type { PublishProtection } from '@/types/publish';

export interface ProtectionOptionProps {
  title: string;
  metadata: string;
  description: string;
  bestFor: string;
  badge?: string;
  selected: boolean;
  onSelect: (value: PublishProtection) => void;
  value: PublishProtection;
}

export function ProtectionOption({ title, metadata, description, bestFor, badge, selected, onSelect, value }: ProtectionOptionProps): React.JSX.Element {
  
  const getIcon = () => {
    switch(value) {
      case 'patent': return <ImageIcon size={20} color={selected ? "#FFBB39" : "#D5C4AE"} />;
      case 'copyright': return <FileText size={20} color={selected ? "#FFBB39" : "#D5C4AE"} />;
      case 'trademark': return <Verified size={20} color={selected ? "#FFBB39" : "#D5C4AE"} />;
      case 'tradesecret': return <Key size={20} color={selected ? "#FFBB39" : "#D5C4AE"} />;
      default: return <FileText size={20} color={selected ? "#FFBB39" : "#D5C4AE"} />;
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => onSelect(value)}
      style={{
        flexDirection: 'column',
        gap: 12,
        padding: 16,
        borderRadius: 12,
        borderWidth: selected ? 2 : 0,
        borderColor: selected ? '#E0A01B' : 'transparent',
        backgroundColor: '#231F1A',
        shadowColor: selected ? '#E0A01B' : '#000000',
        shadowOpacity: selected ? 0.12 : 0.04,
        shadowRadius: selected ? 24 : 4,
        shadowOffset: { width: 0, height: 8 },
        elevation: selected ? 4 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: selected ? 'rgba(255,187,57,0.1)' : '#2D2924', alignItems: 'center', justifyContent: 'center' }}>
            {getIcon()}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16 }}>{title}</Text>
              {badge ? (
                <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: value === 'tradesecret' ? 'rgba(97,222,151,0.1)' : 'rgba(255,187,57,0.2)' }}>
                  <Text style={{ color: value === 'tradesecret' ? '#61DE97' : '#FFBB39', fontFamily: 'Inter_700Bold', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>{badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 10 }}>{metadata}</Text>
          </View>
        </View>
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: selected ? '#FFBB39' : '#2D2924',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selected ? <Check size={16} color="#432C00" strokeWidth={3} /> : <Check size={16} color="transparent" />}
        </View>
      </View>

      <Text style={{ color: selected ? '#E9E1D8' : '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 }}>
        {description}
      </Text>

      <View style={{ padding: 10, borderRadius: 8, backgroundColor: '#1E1B16', flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <Text style={{ color: selected ? '#FFBB39' : '#D5C4AE', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, lineHeight: 16, marginTop: -2 }}>★</Text>
        <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16, flex: 1 }}>
          <Text style={{ color: '#E9E1D8', fontFamily: 'Inter_600SemiBold' }}><T k="auto.0015d5e284">{"Best for:"}</T></Text>
          {bestFor}
        </Text>
      </View>

      {selected ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, paddingHorizontal: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Key size={14} color="#D5C4AE" />
            <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 10 }}><T k="auto.f0c6947164">{"SHA-256 State Tree Lock"}</T></Text>
          </View>
          <Text style={{ color: '#61DE97', fontFamily: 'Inter_400Regular', fontSize: 10 }}><T k="auto.fb0d961195">{"Immutable Stamp"}</T></Text>
        </View>
      ) : null}
    </Pressable>
  );
}
