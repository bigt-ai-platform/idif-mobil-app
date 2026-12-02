import type { SettlementRequest } from '@/services/settlementService';

/**
 * Mock-only verified transfers used by the local settlement simulator. The
 * live path verifies the transaction against the chain relay and never reads
 * these fixtures. Kept under `data/` so demo references stay out of services.
 */
export const SETTLEMENT_FIXTURES: SettlementRequest[] = [
  { txRef: 'TALIA-BIG-5000-VERIFIED', toAddress: 'did:idif:ada-okoye', token: 'BIG', amount: 5000, memo: 'AquaLoop campaign pledge' },
  { txRef: 'BIG-TX-390-VERIFIED', toAddress: 'did:idif:ben-iro', token: 'BIG', amount: 390, memo: 'AquaLoop worklog payout' },
  { txRef: 'NIMBUS-SUB-VERIFIED', toAddress: 'did:idif:nimbusworks', token: 'USD', amount: 250, memo: 'Business subscription' },
  { txRef: 'GREENWAVE-TALIA-200', toAddress: 'did:idif:priya-sharma', token: 'BIG', amount: 200, memo: 'GreenWave pledge' },
  { txRef: 'SOLAR-TALIA-15000', toAddress: 'did:idif:neelesh-chaudhary', token: 'BIG', amount: 15000, memo: 'SolarStream pledge' },
];
