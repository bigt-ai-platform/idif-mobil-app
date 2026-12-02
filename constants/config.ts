import { MONTHLY_USD, annualUsd } from '../idif-backend/src/pricing';
export { USD_PER_BIG, YEARLY_DISCOUNT_PERCENT } from '../idif-backend/src/pricing';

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
/**
 * Backend selection. Only the exact value `live` talks to the real services;
 * everything else (unset, `mock`, or a typo such as `backend`) runs the seeded
 * local simulator. Keep this in sync with `services/backend/config.ts`,
 * `app.config.js` and `scripts/release-check.ts`.
 */
const BACKEND_MODE = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').trim().toLowerCase();
export const isBackendLive = BACKEND_MODE === 'live';
/** True while using mock services. Must be false in production release. */
export const USE_MOCK_API = !isBackendLive;
/** Demo mode: shown in UI as a banner. Must match USE_MOCK_API. */
export const DEMO_MODE = USE_MOCK_API;

/**
 * Developer-only routes and tools (fake clock, failure injection, state
 * gallery, UI kit). Never shown in a production live build.
 */
export function resolveDevToolsEnabled(isDev: boolean, demo: boolean): boolean {
  return isDev || demo;
}
export const DEV_TOOLS_ENABLED = resolveDevToolsEnabled(__DEV__, DEMO_MODE);

/**
 * The assistant and recommendation screens currently run local keyword rules
 * with no backend. Keep them out of live builds until a real service exists.
 */
export const AI_ASSIST_ENABLED = !isBackendLive;

/**
 * Distribution channel. Play builds must not self-update (Google Play policy),
 * while the S3 APK channel keeps the in-app updater. `EXPO_PUBLIC_DISTRIBUTION`
 * is injected by `deploy.apk.sh` (apk) and `eas.json` (play).
 */
const DISTRIBUTION = (process.env.EXPO_PUBLIC_DISTRIBUTION ?? 'play').trim().toLowerCase();
export const APP_DISTRIBUTION: 'play' | 'apk' = DISTRIBUTION === 'apk' ? 'apk' : 'play';
/** True when this build may download and install an APK update. */
export const UPDATER_ENABLED = APP_DISTRIBUTION === 'apk' || __DEV__;

/**
 * HTTPS collector that receives the crash reports defined in
 * `services/crashReporter.ts` (the IDIF backend's `POST /crashes` route).
 * Required for a production live build; the release audit fails when unset.
 */
export const CRASH_REPORT_URL = (process.env.EXPO_PUBLIC_CRASH_REPORT_URL ?? '').trim();

// ── Phase 9: Legal ────────────────────────────────────────────────────────────
/** Bump this integer whenever legal documents change. Stored consent version
 *  is compared to this; if lower, the "Updated terms" screen is shown. */
export const LEGAL_VERSION = 1;

/** Public URLs for each legal document (live on idif.app). */
export const LEGAL_URLS = {
  privacy: 'https://idif.app/privacy',
  terms: 'https://idif.app/terms',
  guidelines: 'https://idif.app/guidelines',
  risk: 'https://idif.app/risk',
  deletion: 'https://idif.app/delete-account',
} as const;

/**
 * Canonical public web host used by share/proof links. Production deploy
 * builds set EXPO_PUBLIC_APP_URL to the host that actually serves the app and
 * `/.well-known/assetlinks.json`; the default keeps local/demo links stable.
 */
export const PUBLIC_APP_URL = (
  process.env.EXPO_PUBLIC_APP_URL ?? 'https://idif.app'
).replace(/\/+$/, '');

/** Support inbox for in-app feedback and account help. */
export const SUPPORT_EMAIL = 'support@idif.app';

/** Printable user guide PDF hosted on S3 next to the APK. The hosted file is
 *  still built from the demo walkthrough source, so the in-app guide only
 *  links it in mock/developer builds. Open it through `regionalAssetUrl` so
 *  Asian phones read the local replica; this EU URL is the fallback. */
export const USER_GUIDE_PDF_PATH = '/apps/idif/docs/guide/idif.pdf';
export const USER_GUIDE_PDF_URL = `https://s3.bigt.ai${USER_GUIDE_PDF_PATH}`;

// ── Phase 9: App version gating ───────────────────────────────────────────────
/** Minimum app version clients must have. Fetched from config service (mock). */
export const MIN_SUPPORTED_VERSION = '1.0.0';
/** Play Store listing URL */
export const PLAY_STORE_URL = 'market://details?id=com.idif.app';
export const PLAY_STORE_URL_FALLBACK = 'https://play.google.com/store/apps/details?id=com.idif.app';

// ── Phase 9: Billing / financial features ────────────────────────────────────
/** Controls how plan purchases are processed.
 *  "none"          → hide all prices and purchase buttons (Android release)
 *  "play-billing"  → reserved for Google Play Billing (not offered yet)
 *  "external-us"   → external payment link (not for Android listing) */
const requestedPlanMode = (process.env.EXPO_PUBLIC_PLAN_PURCHASE_MODE ?? 'none').trim();
export const PLAN_PURCHASE_MODE: 'none' | 'play-billing' | 'external-us' =
  requestedPlanMode === 'play-billing' || requestedPlanMode === 'external-us'
    ? requestedPlanMode
    : 'none';

/** Equity campaign models: opt in for builds that can mint order-chain tokens. */
export const EQUITY_CAMPAIGNS_ENABLED =
  process.env.EXPO_PUBLIC_EQUITY_CAMPAIGNS === '1';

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
    priceMonthly: MONTHLY_USD.Freelancer,
    priceYearly: annualUsd(MONTHLY_USD.Freelancer),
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
    priceMonthly: MONTHLY_USD.Creator,
    priceYearly: annualUsd(MONTHLY_USD.Creator),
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
    priceMonthly: MONTHLY_USD.Institution,
    priceYearly: annualUsd(MONTHLY_USD.Institution),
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
    priceMonthly: MONTHLY_USD.Business,
    priceYearly: annualUsd(MONTHLY_USD.Business),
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
export const MEMO_PREFIX = 'IDIF';
export const MIN_CAMPAIGN_DAYS = 7;
export const MAX_CAMPAIGN_DAYS = 90;
export const MIN_EQUITY_PLEDGE = 100;
export const REQUIRE_SUBSCRIPTION_FOR_CAMPAIGN = false;
export const REQUIRE_KYC_FOR_BACKERS = false;
export const ESCROW_ENABLED = false;

// ── Feed ──────────────────────────────────────────────────────────────────────
export const MAX_POST_LENGTH = 5000;
