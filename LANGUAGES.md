# Languages

The app ships the same language set as the dai platform's content-translation
pipeline (see `../dai/services/graph-indexer/src/translations.ts`):

| Code | Language | Native name |
|---|---|---|
| `en` | English | English |
| `zh` | Chinese (Simplified) | 中文 |
| `de` | German | Deutsch |
| `ja` | Japanese | 日本語 |
| `fr` | French | Français |
| `es` | Spanish | Español |
| `hi` | Hindi | हिन्दी |
| `ar` | Arabic | العربية |
| `pt` | Portuguese (Brazil) | Português |
| `id` | Indonesian | Bahasa Indonesia |
| `ru` | Russian | Русский |
| `ko` | Korean | 한국어 |

## Where it lives

- `constants/config.ts` — `APP_LOCALES`, `LOCALE_META` (native names + RTL flag),
  `resolveLocale()` for device-locale detection.
- `locales/<code>.json` — UI dictionaries. Every file has the same flattened key
  set as `locales/en.json` (enforced by `tests/localeParity.test.ts`, including
  `{{placeholder}}` parity).
- `i18n.ts` — i18next resources, English fallback.
- `components/ui/LanguageSwitch.tsx` — compact pill (auth/onboarding) and
  settings row, both opening the full language sheet.
- `store/settingsStore.ts` — persists the choice; initial value comes from the
  device locale.
- `utils/format.ts` — locale-aware numbers/dates (`zh-CN`, `pt-BR`, `de-DE`, ...).

## Adding or updating a language

1. Add the code to `APP_LOCALES` and an entry to `LOCALE_META`.
2. Copy `locales/en.json` to `locales/<code>.json` and translate every value
   without changing keys or `{{placeholders}}`.
3. Import the file in `i18n.ts` and add it to `resources`.
4. Run `npx jest tests/localeParity.test.ts` and `npx tsc --noEmit`.

## Notes

- Product/technical identifiers stay in English by design (`IDIF`, `BigTangle`,
  `DID`, `did:key`, `CID`, `KYC`, `BIG`, `TRANSFER`, `DELETE`).
- Legal documents still ship only in English and German
  (`locales/legal/{en,de}.json`); other locales fall back to English until the
  legal text is reviewed by counsel.
- Arabic strings are translated, but full RTL mirroring is not enabled yet
  (`I18nManager` would require an app reload). The UI stays LTR.
- Translations were machine-generated and should be reviewed by native
  speakers before a public release, especially payment, KYC and legal copy.
