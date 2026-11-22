/**
 * components/features/legal/LegalSection.tsx
 * Renders an individual section within a legal document.
 */

import React from 'react';
import { View, Text } from 'react-native';

export interface LegalSectionProps {
  title: string;
  body: string;
}

export function LegalSection({ title, body }: LegalSectionProps) {
  return (
    <View className="mb-6">
      <Text
        className="text-white mb-2"
        style={{ fontSize: 17, fontWeight: '600', lineHeight: 24 }}
      >
        {title}
      </Text>
      <Text
        className="text-stone-300"
        style={{ fontSize: 15, lineHeight: 22 }}
      >
        {body}
      </Text>
    </View>
  );
}
