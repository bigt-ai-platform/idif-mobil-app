/**
 * services/configService.ts
 * Mock remote config service for Phase 9 app gating.
 * Returns update requirements, maintenance flags, and feature flags.
 */

import { mockDelay } from './mockDelay';
import { MIN_SUPPORTED_VERSION } from '@/constants/config';

export interface AppConfig {
  minSupportedVersion: string;
  underMaintenance: boolean;
  softUpdateAvailable: boolean;
  latestVersion: string;
}

const configService = {
  /**
   * Fetches remote app configuration (mock).
   * In production, replace with a real fetch to your config CDN.
   */
  async fetchConfig(): Promise<AppConfig> {
    await mockDelay(null, 200, 500);
    return {
      minSupportedVersion: MIN_SUPPORTED_VERSION,
      underMaintenance: false,
      softUpdateAvailable: false,
      latestVersion: '1.0.0',
    };
  },
};

export { configService };
