import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import type { PublishVisibility } from '@/types/publish';

export interface VisibilitySelectorProps {
  value: PublishVisibility;
  onChange: (value: PublishVisibility) => void;
}

const options: Array<{ key: PublishVisibility; label: string; description: string }> = [
  { key: 'private', label: 'Private', description: 'Only you and selected collaborators can access it.' },
  { key: 'invite', label: 'Invite-only', description: 'Share with trusted collaborators and reviewers.' },
  { key: 'public', label: 'Public', description: 'Publish to the IDIF public registry.' },
];

export function VisibilitySelector({ value, onChange }: VisibilitySelectorProps): React.JSX.Element {
  return (
    <View style={{ gap: 10 }}>
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            onPress={() => onChange(option.key)}
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 12,
              padding: 14,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: selected ? '#FFBB39' : 'rgba(157,143,122,0.25)',
              backgroundColor: selected ? 'rgba(255,187,57,0.08)' : '#231F1A',
            }}
          >
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: selected ? '#FFBB39' : '#9D8F7A',
                backgroundColor: selected ? '#FFBB39' : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 2,
              }}
            >
              {selected ? <Check size={12} color="#432C00" /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#E9E1D8', fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14 }}>
                {option.label}
              </Text>
              <Text style={{ color: '#D5C4AE', fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 2 }}>
                {option.description}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
