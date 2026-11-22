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
import { APP_LOCALES, type AppLocale } from '@/constants/config';

const dictionaries: Record<AppLocale, unknown> = { en, zh, de, ja, fr, es, hi, ar, pt, id, ru, ko };

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

function placeholders(value: unknown, prefix = '', out: Record<string, string[]> = {}): Record<string, string[]> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      placeholders(child, prefix ? `${prefix}.${key}` : key, out);
    }
  } else if (typeof value === 'string') {
    out[prefix] = [...value.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)].map((m) => m[1].trim()).sort();
  }
  return out;
}

describe('locale dictionaries', () => {
  const enKeys = flattenKeys(en).sort();
  const enPlaceholders = placeholders(en);

  it('ships a dictionary for every supported locale', () => {
    expect(Object.keys(dictionaries).sort()).toEqual([...APP_LOCALES].sort());
  });

  it.each(APP_LOCALES.filter((code) => code !== 'en'))(
    'keeps %s keys aligned with English',
    (code) => {
      expect(flattenKeys(dictionaries[code]).sort()).toEqual(enKeys);
    },
  );

  it.each(APP_LOCALES.filter((code) => code !== 'en'))(
    'preserves interpolation placeholders in %s',
    (code) => {
      const translated = placeholders(dictionaries[code]);
      for (const key of enKeys) {
        expect({ key, placeholders: translated[key] ?? [] }).toEqual({
          key,
          placeholders: enPlaceholders[key] ?? [],
        });
      }
    },
  );
});
