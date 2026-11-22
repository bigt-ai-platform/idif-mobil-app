/**
 * utils/format.ts
 * Locale-aware formatting utilities using Intl.
 * Formats currency, numbers, percentages, dates, and plural counts based on active locale (en / de).
 * - en: 1,234.50 USD, Nov 12, 2026
 * - de: 1.234,50 USD, 12. Nov. 2026
 */

import { APP_LOCALES, type AppLocale } from '@/constants/config';

/** BCP-47 tag used for Intl formatting (falls back to the app code). */
export function intlLocale(locale: AppLocale): string {
  switch (locale) {
    case 'en': return 'en-US';
    case 'zh': return 'zh-CN';
    case 'pt': return 'pt-BR';
    case 'de': return 'de-DE';
    default: return locale;
  }
}

function isAppLocale(value: string | undefined): value is AppLocale {
  return !!value && (APP_LOCALES as readonly string[]).includes(value);
}

export function formatNumber(value: number, locale: AppLocale = 'en'): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

export function formatProgress(raised: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((raised / target) * 100));
}

export function formatCurrency(
  amount: number,
  arg2: string = 'BIG',
  arg3?: string
): string {
  // Support both (amount, currency, locale) and (amount, locale, currency)
  let locale = 'en-US';
  let currency = 'BIG';

  if (arg3) {
    if (isAppLocale(arg2)) {
      locale = intlLocale(arg2);
      currency = arg3;
    } else {
      currency = arg2;
      locale = isAppLocale(arg3) ? intlLocale(arg3) : 'en-US';
    }
  } else {
    if (isAppLocale(arg2)) {
      locale = intlLocale(arg2);
      currency = 'BIG';
    } else {
      currency = arg2;
    }
  }

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

  return `${formatted} ${currency}`;
}

export function formatPercent(fraction: number, locale: AppLocale = 'en'): string {
  const percent = Math.round(fraction * 100);
  return `${percent}%`;
}

export function formatDate(
  isoDateString: string | number | Date,
  locale: AppLocale = 'en'
): string {
  const d = new Date(isoDateString);
  if (isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(
  isoDateString: string | number | Date,
  locale: AppLocale = 'en'
): string {
  const d = new Date(isoDateString);
  if (isNaN(d.getTime())) return '';

  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function shortenHash(hash: string, chars = 4): string {
  if (!hash) return '';
  if (hash.length <= chars * 2 + 3) return hash;
  return `${hash.slice(0, chars + 2)}...${hash.slice(-chars)}`;
}

function formatFallbackRelativeTime(diffSec: number, locale: AppLocale): string {
  const isPast = diffSec < 0;
  const absSec = Math.abs(diffSec);
  const isDe = locale === 'de';

  if (absSec < 45) {
    if (isPast) return isDe ? 'gerade eben' : 'just now';
    return isDe ? 'in wenigen Sekunden' : 'in a few seconds';
  }

  const diffMin = Math.round(absSec / 60);
  if (diffMin < 60) {
    if (diffMin === 1) {
      return isPast
        ? (isDe ? 'vor 1 Minute' : '1 minute ago')
        : (isDe ? 'in 1 Minute' : 'in 1 minute');
    }
    return isPast
      ? (isDe ? `vor ${diffMin} Minuten` : `${diffMin} minutes ago`)
      : (isDe ? `in ${diffMin} Minuten` : `in ${diffMin} minutes`);
  }

  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) {
    if (diffHours === 1) {
      return isPast
        ? (isDe ? 'vor 1 Stunde' : '1 hour ago')
        : (isDe ? 'in 1 Stunde' : 'in 1 hour');
    }
    return isPast
      ? (isDe ? `vor ${diffHours} Stunden` : `${diffHours} hours ago`)
      : (isDe ? `in ${diffHours} Stunden` : `in ${diffHours} hours`);
  }

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) {
    if (diffDays === 1) {
      return isPast
        ? (isDe ? 'gestern' : 'yesterday')
        : (isDe ? 'morgen' : 'tomorrow');
    }
    return isPast
      ? (isDe ? `vor ${diffDays} Tagen` : `${diffDays} days ago`)
      : (isDe ? `in ${diffDays} Tagen` : `in ${diffDays} days`);
  }

  const diffMonths = Math.round(diffDays / 30);
  if (diffMonths < 12) {
    if (diffMonths === 1) {
      return isPast
        ? (isDe ? 'vor 1 Monat' : '1 month ago')
        : (isDe ? 'in 1 Monat' : 'in 1 month');
    }
    return isPast
      ? (isDe ? `vor ${diffMonths} Monaten` : `${diffMonths} months ago`)
      : (isDe ? `in ${diffMonths} Monaten` : `in ${diffMonths} months`);
  }

  const diffYears = Math.round(diffDays / 365);
  if (diffYears === 1) {
    return isPast
      ? (isDe ? 'vor 1 Jahr' : '1 year ago')
      : (isDe ? 'in 1 Jahr' : 'in 1 year');
  }
  return isPast
    ? (isDe ? `vor ${diffYears} Jahren` : `${diffYears} years ago`)
    : (isDe ? `in ${diffYears} Jahren` : `in ${diffYears} years`);
}

export function formatRelativeTime(
  isoDateString?: string | number | Date | null,
  locale: AppLocale = 'en'
): string {
  if (!isoDateString) return '';
  const d = new Date(isoDateString);
  if (isNaN(d.getTime())) return '';
  const now = Date.now();
  const diffSec = Math.round((d.getTime() - now) / 1000);

  // Hermes / React Native does not support Intl.RelativeTimeFormat
  if (
    typeof Intl !== 'undefined' &&
    typeof (Intl as any).RelativeTimeFormat === 'function'
  ) {
    try {
      const rtf = new (Intl as any).RelativeTimeFormat(
        intlLocale(locale),
        { numeric: 'auto' }
      );

      const absSec = Math.abs(diffSec);
      if (absSec < 60) return rtf.format(diffSec, 'second');
      const diffMin = Math.round(diffSec / 60);
      if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute');
      const diffHours = Math.round(diffMin / 60);
      if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
      const diffDays = Math.round(diffHours / 24);
      if (Math.abs(diffDays) < 30) return rtf.format(diffDays, 'day');
      const diffMonths = Math.round(diffDays / 30);
      if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, 'month');
      const diffYears = Math.round(diffDays / 365);
      return rtf.format(diffYears, 'year');
    } catch {
      // Fall through to JS fallback
    }
  }

  return formatFallbackRelativeTime(diffSec, locale);
}
