import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import en from '@/locales/en.json';
import zh from '@/locales/zh.json';
import de from '@/locales/de.json';
import ja from '@/locales/ja.json';
import fr from '@/locales/fr.json';
import es from '@/locales/es.json';
import hi from '@/locales/hi.json';
import ar from '@/locales/ar.json';
import pt from '@/locales/pt.json';
import id from '@/locales/id.json';
import ru from '@/locales/ru.json';
import ko from '@/locales/ko.json';
import { APP_LOCALES, resolveLocale } from '@/constants/config';

export const resources = {
  en: { translation: en },
  zh: { translation: zh },
  de: { translation: de },
  ja: { translation: ja },
  fr: { translation: fr },
  es: { translation: es },
  hi: { translation: hi },
  ar: { translation: ar },
  pt: { translation: pt },
  id: { translation: id },
  ru: { translation: ru },
  ko: { translation: ko },
} as const;

const deviceLocale = resolveLocale(getLocales()[0]?.languageCode);

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: deviceLocale,
    fallbackLng: 'en',
    supportedLngs: [...APP_LOCALES],
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });
}

export default i18n;
