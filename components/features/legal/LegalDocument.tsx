/**
 * components/features/legal/LegalDocument.tsx
 * Renders a scrollable legal document with a "Last updated" line, section list,
 * and an "Open on the web" link at the bottom.
 */

import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, Linking } from 'react-native';
import { useT } from '@/hooks/useT';

export interface LegalSection {
  title: string;
  body: string;
}

interface LegalDocumentProps {
  lastUpdated: string;
  sections: LegalSection[];
  webUrl: string;
}

export function LegalDocument({ lastUpdated, sections, webUrl }: LegalDocumentProps) {
  const { t } = useT();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
    >
      <Text className="text-stone-400 text-sm mb-6">
        {t('legal.lastUpdated', 'Last updated {{date}}', { date: lastUpdated })}
      </Text>

      {sections.map((section, i) => (
        <View key={i} className="mb-6">
          <Text
            className="text-white mb-2"
            style={{ fontSize: 17, fontWeight: '600', lineHeight: 24 }}
          >
            {section.title}
          </Text>
          <Text
            className="text-stone-300"
            style={{ fontSize: 15, lineHeight: 22 }}
          >
            {section.body}
          </Text>
        </View>
      ))}

      <TouchableOpacity
        onPress={() => Linking.openURL(webUrl)}
        className="mt-4 py-3 items-center"
        accessibilityRole="link"
        accessibilityLabel={t('legal.openOnWeb', 'Open on the web')}
      >
        <Text className="text-amber-500 text-sm font-semibold underline">
          {t('legal.openOnWeb', 'Open on the web')}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
