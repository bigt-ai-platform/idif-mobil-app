import React from 'react';
import { Text, Pressable } from 'react-native';
import { useSettingsStore } from '@/store/settingsStore';
import { useT } from '@/hooks/useT';

export function LanguageSwitch({ className }: { className?: string }): React.JSX.Element {
  const { locale } = useT();
  const setLocale = useSettingsStore((s) => s.setLocale);

  const toggle = () => {
    setLocale(locale === 'de' ? 'en' : 'de');
  };

  return (
    <Pressable
      onPress={toggle}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Switch language, currently ${locale === 'de' ? 'German' : 'English'}`}
      className={`flex-row items-center bg-[#231F1A] border border-[#38342E] rounded-full px-2.5 py-1 ${className ?? ''}`}
      style={{ gap: 4 }}
    >
      <Text
        style={{
          fontSize: 11,
          fontFamily: 'Inter_600SemiBold',
          color: locale === 'en' ? '#FFBB39' : '#9D8F7A',
        }}
      >
        EN
      </Text>
      <Text style={{ fontSize: 10, color: '#504534' }}>|</Text>
      <Text
        style={{
          fontSize: 11,
          fontFamily: 'Inter_600SemiBold',
          color: locale === 'de' ? '#FFBB39' : '#9D8F7A',
        }}
      >
        DE
      </Text>
    </Pressable>
  );
}
