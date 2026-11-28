/**
 * Services Index & Domain API Contracts
 * Central gateway exporting domain services and mock/real API toggle.
 */

import { authService } from './authService';
import { proofService } from './proofService';
import { publishService } from './publishService';
import { projectService } from './projectService';
import { campaignService } from './campaignService';
import { fundingService } from './fundingService';
import { settlementService } from './settlementService';
import { walletService } from './walletService';
import { walletReadService } from './walletReadService';
import { matchingService } from './matchingService';
import { aiService } from './aiService';
import { notificationService } from './notificationService';
import { fileService } from './fileService';
import { searchService } from './searchService';
import { feedService } from './feedService';
import { homeService } from './homeService';
import { chainService } from './chainService';
import { mockDelay, setSimulateFailure, getSimulateFailure } from './mockDelay';
import { isBackendLive, backendUrls } from './backend/config';
import { USE_MOCK_API as CONFIG_USE_MOCK_API } from '@/constants/config';
import { syncBackendState } from './backend/sync';

/**
 * Feature flag for switching between local mock services and remote backend API.
 * Defaults to true for phase testing and development; `EXPO_PUBLIC_BACKEND_MODE=live`
 * switches the app to the dai backend (see BACKEND_INTEGRATION.md).
 */
export const USE_MOCK_API = CONFIG_USE_MOCK_API;

export interface ApiClientConfig {
  baseUrl: string;
  useMock: boolean;
  timeoutMs: number;
}

export const defaultApiConfig: ApiClientConfig = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://api.idif.app/v1',
  useMock: USE_MOCK_API,
  timeoutMs: 15000,
};

// Re-export services
export {
  authService,
  proofService,
  publishService,
  projectService,
  campaignService,
  fundingService,
  settlementService,
  walletService,
  walletReadService,
  matchingService,
  aiService,
  notificationService,
  fileService,
  searchService,
  feedService,
  homeService,
  chainService,
  mockDelay,
  setSimulateFailure,
  getSimulateFailure,
  isBackendLive,
  backendUrls,
  syncBackendState,
};
