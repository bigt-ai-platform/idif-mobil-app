/**
 * app/legal/licenses.tsx
 * Open-source licenses screen.
 */

import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/ui/Header';
import { LicenseList } from '@/components/features/legal/LicenseList';
import { LicenseDetail } from '@/components/features/legal/LicenseDetail';
import type { LicenseEntry } from '@/components/features/legal/types';
import licensesData from '@/assets/licenses.json';
import { useSafeBack } from '@/hooks/useSafeBack';
import { useT } from '@/hooks/useT';

export default function LicensesScreen() {
  const { t } = useT();
  const onBack = useSafeBack('/legal');
  const [selected, setSelected] = useState<LicenseEntry | null>(null);

  return (
    <SafeAreaView className="flex-1 bg-stone-950" edges={['top']}>
      <Header
        title={selected ? selected.name : t('legal.licenses', 'Open-Source Licenses')}
        onBack={selected ? () => setSelected(null) : onBack}
      />
      <View className="flex-1">
        {selected ? (
          <LicenseDetail entry={selected} />
        ) : (
          <LicenseList
            licenses={licensesData as LicenseEntry[]}
            onSelect={setSelected}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
