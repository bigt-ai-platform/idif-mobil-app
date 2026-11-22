/**
 * app/legal/guidelines.tsx
 * In-app Community Guidelines document screen.
 */

import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { LegalDocument } from '@/components/features/legal/LegalDocument';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';
import { LEGAL_URLS } from '@/constants/config';
import legalEn from '@/locales/legal/en.json';
import legalDe from '@/locales/legal/de.json';

export default function CommunityGuidelinesScreen() {
  const { t, locale } = useT();
  const onBack = useSafeBack('/legal');
  const legalData = locale === 'de' ? legalDe : legalEn;
  const doc = legalData.guidelines;

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('legal.guidelines', 'Community Guidelines')}
        onBack={onBack}
      />
      <LegalDocument
        lastUpdated={doc.lastUpdated}
        sections={doc.sections}
        webUrl={LEGAL_URLS.guidelines}
      />
    </SafeAreaView>
  );
}
