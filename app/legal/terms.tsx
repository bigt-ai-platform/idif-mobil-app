/**
 * app/legal/terms.tsx
 * In-app Terms of Service document screen.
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

export default function TermsOfServiceScreen() {
  const { t, locale } = useT();
  const onBack = useSafeBack('/legal');
  const legalData = locale === 'de' ? legalDe : legalEn;
  const doc = legalData.terms;

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={t('legal.terms', 'Terms of Service')}
        onBack={onBack}
      />
      <LegalDocument
        lastUpdated={doc.lastUpdated}
        sections={doc.sections}
        webUrl={LEGAL_URLS.terms}
      />
    </SafeAreaView>
  );
}
