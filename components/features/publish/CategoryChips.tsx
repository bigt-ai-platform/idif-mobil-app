import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Category } from '@/types/publish';

export interface CategoryChipsProps {
  value: string;
  onChange: (value: string) => void;
}

const options = ['Mobile Apps', 'Projects', 'Prototypes', 'Ideas'];
const colors = ['#4E7DE8', '#FFBB39', '#61DE97', '#FFB59E'];

export function CategoryChips({ value, onChange }: CategoryChipsProps): React.JSX.Element {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((option, index) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={option}
            onPress={() => onChange(option)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: selected ? colors[index] : 'rgba(157,143,122,0.25)',
              backgroundColor: selected ? `${colors[index]}22` : '#231F1A',
            }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: colors[index] }} />
            <Text style={{ color: selected ? '#E9E1D8' : '#D5C4AE', fontFamily: 'Inter_500Medium', fontSize: 12 }}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
