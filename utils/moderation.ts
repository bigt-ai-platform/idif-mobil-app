/**
 * utils/moderation.ts
 * Client-side content check for obvious guideline violations.
 * NOTE: Real moderation must run server-side. This is a client-side hint only.
 */

import type { AppLocale } from '@/constants/config';

const BLOCKED_WORDS_EN: string[] = [
  'fuck', 'shit', 'cunt', 'nigger', 'faggot', 'bitch', 'asshole',
  'kill yourself', 'kys', 'rape', 'nazi',
];

const BLOCKED_WORDS_DE: string[] = [
  'scheiße', 'arschloch', 'fick', 'hurensohn', 'wichser',
  'vergewaltigung', 'nazi',
];

/**
 * Returns true if the content may violate community guidelines.
 * @param text    The text to check
 * @param locale  Current app locale
 */
export function mayViolateGuidelines(text: string, locale: AppLocale): boolean {
  const lower = text.toLowerCase();
  const words = locale === 'de'
    ? [...BLOCKED_WORDS_EN, ...BLOCKED_WORDS_DE]
    : BLOCKED_WORDS_EN;
  return words.some((word) => lower.includes(word));
}
