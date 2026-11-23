export const TOKEN_SYMBOL = 'BIG';
export const APP_LOCALES = ['en', 'zh', 'de', 'ja', 'fr', 'es', 'hi', 'ar', 'pt', 'id', 'ru', 'ko'] as const;
export type AppLocale = (typeof APP_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = 'en';

/** Display metadata for the language picker. Order mirrors APP_LOCALES. */
export const LOCALE_META: Record<AppLocale, { name: string; nativeName: string; rtl?: boolean }> = {
  en: { name: 'English', nativeName: 'English' },
  zh: { name: 'Chinese', nativeName: '中文' },
  de: { name: 'German', nativeName: 'Deutsch' },
  ja: { name: 'Japanese', nativeName: '日本語' },
  fr: { name: 'French', nativeName: 'Français' },
  es: { name: 'Spanish', nativeName: 'Español' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी' },
  ar: { name: 'Arabic', nativeName: 'العربية', rtl: true },
  pt: { name: 'Portuguese', nativeName: 'Português' },
  id: { name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  ru: { name: 'Russian', nativeName: 'Русский' },
  ko: { name: 'Korean', nativeName: '한국어' },
};

/** Resolve a device language code to a supported locale (default English). */
export function resolveLocale(code: string | undefined | null): AppLocale {
  const base = (code ?? '').toLowerCase().split('-')[0];
  return (APP_LOCALES as readonly string[]).includes(base) ? (base as AppLocale) : DEFAULT_LOCALE;
}

// ── Phase 9: Build flags ──────────────────────────────────────────────────────
/** True while using mock services. Must be false in production release. */
export const USE_MOCK_API = process.env.EXPO_PUBLIC_BACKEND_MODE?.toLowerCase() !== 'live';
/** Demo mode: shown in UI as a banner. Must match USE_MOCK_API. */
export const DEMO_MODE = USE_MOCK_API;

// ── Phase 9: Legal ────────────────────────────────────────────────────────────
/** Bump this integer whenever legal documents change. Stored consent version
 *  is compared to this; if lower, the "Updated terms" screen is shown. */
export const LEGAL_VERSION = 1;

/** Public URLs for each legal document (replace with real URLs before launch). */
export const LEGAL_URLS = {
  privacy: 'https://idif.app/privacy',
  terms: 'https://idif.app/terms',
  guidelines: 'https://idif.app/guidelines',
  risk: 'https://idif.app/risk',
  deletion: 'https://idif.app/delete-account',
} as const;

/** Printable version of the live demo guide (IDIF_DEMO.md), hosted on S3 next
 *  to the APK. Open it through `regionalAssetUrl` so Asian phones read the
 *  local replica; this EU URL is the fallback. */
export const DEMO_GUIDE_PDF_PATH = '/apps/idif/docs/demo/idif.pdf';
export const DEMO_GUIDE_PDF_URL = `https://s3.bigt.ai${DEMO_GUIDE_PDF_PATH}`;

// ── Phase 9: App version gating ───────────────────────────────────────────────
/** Minimum app version clients must have. Fetched from config service (mock). */
export const MIN_SUPPORTED_VERSION = '1.0.0';
/** Play Store listing URL */
export const PLAY_STORE_URL = 'market://details?id=com.idif.app';
export const PLAY_STORE_URL_FALLBACK = 'https://play.google.com/store/apps/details?id=com.idif.app';

// ── Phase 9: Billing / financial features ────────────────────────────────────
/** Controls how plan purchases are processed.
 *  "none"          → hide all prices and purchase buttons (Android release)
 *  "play-billing"  → use Google Play Billing (not yet implemented)
 *  "external-us"   → external payment link (not for Android listing) */
export const PLAN_PURCHASE_MODE: 'none' | 'play-billing' | 'external-us' = 'none';

/** Equity campaign models: disabled by default for the Play build. */
export const EQUITY_CAMPAIGNS_ENABLED = false;

// ── Plans ────────────────────────────────────────────────────────────────────
export interface PlanDefinition {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;      // after YEARLY_DISCOUNT_PERCENT
  token: string;
  priceConfirmed: boolean;
  storageQuotaGb: number;
  canCreateCampaign: boolean;
  premiumMatching: boolean;
  features: readonly string[];
}

export const YEARLY_DISCOUNT_PERCENT = 10;

export const PLANS: Record<string, PlanDefinition> = {
  Student: {
    id: 'Student',
    name: 'Student',
    priceMonthly: 0,
    priceYearly: 0,
    token: 'USD',
    priceConfirmed: false,
    storageQuotaGb: 5,
    canCreateCampaign: false,
    premiumMatching: false,
    features: ['5 GB storage', 'Publish & timestamp', 'Proof certificate'],
  },
  Freelancer: {
    id: 'Freelancer',
    name: 'Freelancer',
    priceMonthly: 19,
    priceYearly: Math.round(19 * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)),
    token: 'USD',
    priceConfirmed: false,
    storageQuotaGb: 50,
    canCreateCampaign: true,
    premiumMatching: false,
    features: ['50 GB storage', 'Reward campaigns', 'Project collaboration'],
  },
  Creator: {
    id: 'Creator',
    name: 'Creator',
    priceMonthly: 49,
    priceYearly: Math.round(49 * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)),
    token: 'USD',
    priceConfirmed: false,
    storageQuotaGb: 200,
    canCreateCampaign: true,
    premiumMatching: true,
    features: ['200 GB storage', 'All campaign models', 'Premium matching'],
  },
  Institution: {
    id: 'Institution',
    name: 'Institution',
    priceMonthly: 149,
    priceYearly: Math.round(149 * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)),
    token: 'USD',
    priceConfirmed: false,
    storageQuotaGb: 1000,
    canCreateCampaign: true,
    premiumMatching: true,
    features: ['1 TB storage', 'Multi-project teams', 'Priority support'],
  },
  Business: {
    id: 'Business',
    name: 'Business',
    priceMonthly: 250,   // only confirmed value
    priceYearly: Math.round(250 * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100)),
    token: 'USD',
    priceConfirmed: true,
    storageQuotaGb: 5000,
    canCreateCampaign: true,
    premiumMatching: true,
    features: ['5 TB storage', 'Unlimited campaigns', 'Dedicated support'],
  },
} as const;

export const FREE_PLAN: PlanDefinition = {
  id: 'Free',
  name: 'Free',
  priceMonthly: 0,
  priceYearly: 0,
  token: 'USD',
  priceConfirmed: true,
  storageQuotaGb: 1,
  canCreateCampaign: false,
  premiumMatching: false,
  features: ['1 GB storage', 'Publish & timestamp', 'Proof certificate'],
};

// ── Platform ──────────────────────────────────────────────────────────────────
export const PLATFORM_ADDRESS = 'BIG1IDIFPlatformAddress00000000000';
export const SUBSCRIPTION_MEMO_PREFIX = 'IDIF-SUB';
export const SYSTEM_ISSUER_DID = 'did:idif:system-issuer';

// ── Funding ───────────────────────────────────────────────────────────────────
/** USD value of 1 BIG token */
export const USD_PER_BIG = 0.5;
export const MEMO_PREFIX = 'IDIF';
export const MIN_CAMPAIGN_DAYS = 7;
export const MAX_CAMPAIGN_DAYS = 90;
export const MIN_EQUITY_PLEDGE = 100;
export const REQUIRE_SUBSCRIPTION_FOR_CAMPAIGN = false;
export const REQUIRE_KYC_FOR_BACKERS = false;
export const ESCROW_ENABLED = false;

// ── Feed ──────────────────────────────────────────────────────────────────────
export const MAX_POST_LENGTH = 5000;
