/**
 * components/features/legal/LicenseList.tsx
 * Searchable list of open-source packages from assets/licenses.json.
 */

import React, { useState, useMemo } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity } from 'react-native';
import { useT } from '@/hooks/useT';
import type { LicenseEntry } from './types';

interface LicenseListProps {
  licenses: LicenseEntry[];
  onSelect: (entry: LicenseEntry) => void;
}

export function LicenseList({ licenses, onSelect }: LicenseListProps) {
  const { t } = useT();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return licenses;
    return licenses.filter((l) => l.name.toLowerCase().includes(q));
  }, [licenses, query]);

  return (
    <View className="flex-1">
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('legal.licenseSearch', 'Search packages...')}
        placeholderTextColor="#6B6359"
        className="mx-4 mb-3 px-4 py-3 rounded-xl bg-stone-900 border border-stone-800 text-white text-sm"
        accessibilityLabel={t('legal.licenseSearch', 'Search packages')}
      />
      {filtered.length === 0 ? (
        <Text className="text-stone-500 text-sm text-center mt-10">
          {t('legal.noLicenses', 'No packages found.')}
        </Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.name}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 60 }}
          ItemSeparatorComponent={() => <View className="h-px bg-stone-800" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => onSelect(item)}
              className="py-3.5 flex-row items-center justify-between"
              accessibilityRole="button"
            >
              <View className="flex-1 mr-3">
                <Text className="text-white text-sm font-medium">{item.name}</Text>
                <Text className="text-stone-400 text-xs mt-0.5">{item.version}</Text>
              </View>
              <Text className="text-amber-500/80 text-xs font-semibold">{item.license}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
