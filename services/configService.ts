/**
 * Remote app configuration.
 *
 * Set `EXPO_PUBLIC_CONFIG_URL` to a JSON document:
 *   { minSupportedVersion, underMaintenance, softUpdateAvailable, latestVersion }
 *
 * Without a URL the app falls back to the compiled defaults (no gate), so a
 * demo build never gets stuck on a missing config endpoint.
 */
import Constants from 'expo-constants';
import { mockDelay } from './mockDelay';
import { MIN_SUPPORTED_VERSION } from '@/constants/config';
import { isBackendLive } from './backend/config';

export interface AppConfig {
  minSupportedVersion: string;
  underMaintenance: boolean;
  softUpdateAvailable: boolean;
  latestVersion: string;
}

const CONFIG_URL = (process.env.EXPO_PUBLIC_CONFIG_URL ?? '').trim();
const INSTALLED_VERSION =
  Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';

const DEFAULTS: AppConfig = {
  minSupportedVersion: MIN_SUPPORTED_VERSION,
  underMaintenance: false,
  softUpdateAvailable: false,
  latestVersion: INSTALLED_VERSION,
};

const configService = {
  async fetchConfig(): Promise<AppConfig> {
    if (!CONFIG_URL) {
      if (!isBackendLive) await mockDelay(null, 200, 500);
      return { ...DEFAULTS };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await fetch(`${CONFIG_URL}?t=${Date.now()}`, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`config ${response.status}`);
      const body = (await response.json()) as Partial<AppConfig>;
      return {
        minSupportedVersion:
          typeof body.minSupportedVersion === 'string'
            ? body.minSupportedVersion
            : DEFAULTS.minSupportedVersion,
        underMaintenance: body.underMaintenance === true,
        softUpdateAvailable: body.softUpdateAvailable === true,
        latestVersion:
          typeof body.latestVersion === 'string'
            ? body.latestVersion
            : DEFAULTS.latestVersion,
      };
    } finally {
      clearTimeout(timer);
    }
  },
};

export { configService };
