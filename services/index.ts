/**
 * Services Index & Domain API Contracts
 * Central gateway exporting domain services and mock/real API toggle.
 */

import { authService } from './authService';
import { proofService } from './proofService';
import { publishService } from './publishService';
import { campaignService } from './campaignService';
import { settlementService } from './settlementService';
import { walletService } from './walletService';
import { walletReadService } from './walletReadService';
import { matchingService } from './matchingService';
import { aiService } from './aiService';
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

// Re-export services
export {
  authService,
  proofService,
  publishService,
  campaignService,
  settlementService,
  walletService,
  walletReadService,
  matchingService,
  aiService,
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
