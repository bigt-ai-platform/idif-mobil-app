import { T } from '@/components/ui/T';
/**
 * components/features/legal/LicenseDetail.tsx
 * Shows full license text for a single package.
 */

import React from 'react';
import { ScrollView, View, Text } from 'react-native';
import type { LicenseEntry } from './types';
import { useT } from '@/hooks/useT';

interface LicenseDetailProps {
  entry: LicenseEntry;
}

export function LicenseDetail({ entry }: LicenseDetailProps) {
  const { t } = useT();
  return (
    <ScrollView
      contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-white text-base font-bold mb-1">{entry.name}</Text>
      <Text className="text-stone-400 text-xs mb-1">
        {t('legal.version_pkg', 'Version')}: {entry.version}
      </Text>
      <Text className="text-amber-500/80 text-xs font-semibold mb-4">
        {t('legal.license', 'License')}: {entry.license}
      </Text>
      {entry.repository && (
        <Text className="text-stone-400 text-xs mb-4">{entry.repository}</Text>
      )}
      {entry.licenseText ? (
        <View className="bg-stone-900 rounded-xl p-4">
          <Text className="text-stone-300 text-xs" style={{ lineHeight: 18, fontFamily: 'monospace' }}>
            {entry.licenseText}
          </Text>
        </View>
      ) : (
        <Text className="text-stone-500 text-sm italic"><T k="auto.aa1744eead">{"No license text available."}</T></Text>
      )}
    </ScrollView>
  );
}
