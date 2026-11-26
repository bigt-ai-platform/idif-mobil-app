/**
 * components/features/account/TypedConfirmField.tsx
 * Requires the user to explicitly type 'DELETE' to confirm deletion.
 */

import React from 'react';
import { View, Text, TextInput } from 'react-native';
import { useT } from '@/hooks/useT';

interface TypedConfirmFieldProps {
  value: string;
  onChange: (val: string) => void;
}

export function TypedConfirmField({ value, onChange }: TypedConfirmFieldProps) {
  const { t } = useT();

  return (
    <View className="my-3">
      <Text className="text-stone-300 text-xs font-medium mb-1.5 uppercase tracking-wide">
        {t('account.typeDelete', 'Type DELETE to confirm')}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="DELETE"
        placeholderTextColor="#6B6359"
        autoCapitalize="characters"
        autoCorrect={false}
        testID="delete-confirm-input"
        className="bg-stone-900 border border-stone-800 rounded-xl px-4 py-3 text-stone-200 text-sm font-mono"
      />
    </View>
  );
}
