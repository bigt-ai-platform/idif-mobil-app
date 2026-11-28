/**
 * components/features/legal/ConsentBlock.tsx
 * Two-checkbox consent gate used at registration (step 1).
 * "Create account" must stay disabled until both boxes are checked.
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckSquare, Square } from 'lucide-react-native';
import { useT } from '@/hooks/useT';

export interface ConsentState {
  ageConfirmed: boolean;
  termsConfirmed: boolean;
}

interface ConsentBlockProps {
  value: ConsentState;
  onChange: (next: ConsentState) => void;
}

interface CheckRowProps {
  checked: boolean;
  onPress: () => void;
  children: React.ReactNode;
}

/** Module scope: defining components inside render remounts them every pass. */
function CheckRow({ checked, onPress, children }: CheckRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-row items-start gap-3 py-2"
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View className="mt-0.5">
        {checked ? (
          <CheckSquare size={20} color="#FFBB39" />
        ) : (
          <Square size={20} color="#6B6359" />
        )}
      </View>
      <View className="flex-1">{children}</View>
    </TouchableOpacity>
  );
}

export function ConsentBlock({ value, onChange }: ConsentBlockProps) {
  const { t } = useT();
  const router = useRouter();

  const toggle = (field: keyof ConsentState) => {
    onChange({ ...value, [field]: !value[field] });
  };

  return (
    <View className="mt-4 p-4 rounded-2xl bg-stone-900 border border-stone-800">
      <CheckRow
        checked={value.ageConfirmed}
        onPress={() => toggle('ageConfirmed')}
      >
        <Text className="text-stone-200 text-sm leading-5">
          {t('consent.ageConfirm', 'I am 18 years of age or older')}
        </Text>
      </CheckRow>

      <CheckRow
        checked={value.termsConfirmed}
        onPress={() => toggle('termsConfirmed')}
      >
        <Text className="text-stone-200 text-sm leading-5">
          {t('consent.termsConfirm', 'I agree to the')}{' '}
          <Text
            className="text-amber-500 underline"
            onPress={() => router.push('/legal/terms' as any)}
          >
            {t('consent.termsLink', 'Terms of Service')}
          </Text>
          {' '}{t('consent.and', 'and')}{' '}
          <Text
            className="text-amber-500 underline"
            onPress={() => router.push('/legal/privacy' as any)}
          >
            {t('consent.privacyLink', 'Privacy Policy')}
          </Text>
        </Text>
      </CheckRow>

      {(!value.ageConfirmed || !value.termsConfirmed) && (
        <Text className="text-stone-500 text-xs mt-2">
          {t('consent.bothRequired', 'Both checkboxes are required to create an account')}
        </Text>
      )}
    </View>
  );
}
