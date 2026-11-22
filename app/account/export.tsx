/**
 * app/account/export.tsx
 * Screen for exporting user data in JSON format per GDPR/privacy standards.
 */

import React from 'react';
import { View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { ExportPanel } from '@/components/features/account/ExportPanel';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';

export default function ExportDataScreen() {
  const { t } = useT();
  const onBack = useSafeBack('/(tabs)/profile/settings');

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('account.exportTitle', 'Export my data')}
        onBack={onBack}
      />
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <ExportPanel />
      </ScrollView>
    </SafeAreaView>
  );
}
