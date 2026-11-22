import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import en from '@/locales/en.json';
import de from '@/locales/de.json';

export const resources = { en: { translation: en }, de: { translation: de } } as const;

const deviceLocale = getLocales()[0]?.languageCode?.startsWith('de') ? 'de' : 'en';

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: deviceLocale,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });
}

export default i18n;
