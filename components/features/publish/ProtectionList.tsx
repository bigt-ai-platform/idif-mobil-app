import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { PROTECTION_OPTIONS, type PublishProtection } from '@/types/publish';
import { ProtectionOption } from './ProtectionOption';

export interface ProtectionListProps {
  value: PublishProtection | null;
  onSelect: (value: PublishProtection) => void;
}

export function ProtectionList({ value, onSelect }: ProtectionListProps): React.JSX.Element {
  const frameworkOptions = PROTECTION_OPTIONS;
  const display: Record<string, { title: string; metadata: string; badge?: string }> = {
    patent: { title: 'Patent Prior Art', metadata: 'WIPO Priority • Paris Conv. Art. 4', badge: 'Most adopted' },
    copyright: { title: 'Copyright Protection', metadata: 'Berne Convention • Source Timestamp' },
    trademark: { title: 'Trademark & Brand Mark', metadata: 'Madrid Protocol • Commerce Priority' },
    'tradesecret': { title: 'Trade secret', metadata: 'Confidential know-how and methods' },
    design: { title: 'Design', metadata: 'Product appearance • Visual features' },
  };


  return (
    <View style={{ gap: 16 }}>
      {frameworkOptions.map((option) => {
        const item = display[option.key];
        return (
        <View key={option.key} style={{ opacity: 1 }}>
          <ProtectionOption
            title={item.title}
            metadata={item.metadata}
            description={option.description}
            bestFor={option.bestFor}
            badge={item.badge}
            selected={value === option.key}
            value={option.key}
            onSelect={onSelect}
          />
        </View>
        );
      })}


    </View>
  );
}
