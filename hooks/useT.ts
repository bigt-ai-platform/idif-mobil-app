import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettingsStore } from '@/store/settingsStore';
import i18n from '@/i18n';
import { DEFAULT_LOCALE, resolveLocale, type AppLocale } from '@/constants/config';

export function useT() {
  const { t: baseT } = useTranslation();
  const pseudoGerman = useSettingsStore((s) => s.pseudoGermanEnabled);
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    if (locale && i18n.language !== locale) {
      void i18n.changeLanguage(locale);
    }
  }, [locale]);

  const t = (key: any, defaultValOrOptions?: any, options?: any): string => {
    let result = baseT(key, defaultValOrOptions, options);
    if (pseudoGerman && typeof result === 'string' && result.length > 0) {
      const extraLen = Math.max(2, Math.round(result.length * 0.4));
      result = `${result} (${'—'.repeat(extraLen)})`;
    }
    return (result ?? '') as string;
  };

  return { t, locale: (locale || resolveLocale(i18n.language) || DEFAULT_LOCALE) as AppLocale };
}
