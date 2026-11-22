/**
 * components/features/legal/LegalLinksGroup.tsx
 * A settings-style group of tappable rows linking to each legal screen.
 * Used in Settings, Help and About.
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useT } from '@/hooks/useT';

interface LegalLink {
  labelKey: string;
  route: string;
}

const LEGAL_LINKS: LegalLink[] = [
  { labelKey: 'legal.privacy', route: '/legal/privacy' },
  { labelKey: 'legal.terms', route: '/legal/terms' },
  { labelKey: 'legal.guidelines', route: '/legal/guidelines' },
  { labelKey: 'legal.risk', route: '/legal/risk' },
  { labelKey: 'legal.licenses', route: '/legal/licenses' },
];

interface LegalLinksGroupProps {
  /** Show the group header label */
  showHeader?: boolean;
}

export function LegalLinksGroup({ showHeader = true }: LegalLinksGroupProps) {
  const { t } = useT();
  const router = useRouter();

  return (
    <View>
      {showHeader && (
        <Text className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2 mt-6">
          {t('legal.legalGroup', 'Legal')}
        </Text>
      )}
      <View className="rounded-2xl overflow-hidden border border-stone-800">
        {LEGAL_LINKS.map((link, i) => (
          <TouchableOpacity
            key={link.route}
            onPress={() => router.push(link.route as any)}
            className={`flex-row items-center justify-between px-4 py-3.5 bg-stone-900 ${
              i < LEGAL_LINKS.length - 1 ? 'border-b border-stone-800' : ''
            }`}
            accessibilityRole="button"
          >
            <Text className="text-stone-200 text-sm">{t(link.labelKey as any)}</Text>
            <ChevronRight size={16} color="#9D8F7A" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
