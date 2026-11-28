import { mockDelay } from '@/services/mockDelay';
import { useSettingsStore, type SettlementFailureReason } from '@/store/settingsStore';
import { isBackendLive } from './backend/config';
import { chainTransactionStatus } from './backend/api';

export interface SettlementRequest {
  txRef: string;
  toAddress: string;
  token: string;
  amount: number;
  memo: string;
}

export type SettlementResult =
  | { settled: true; verifiedAt: string; txRef: string }
  | { settled: false; pending: true; reason: string; txRef: string }
  | { settled: false; pending: false; reason: string; txRef: string; failureCode?: SettlementFailureReason };

const fixtures: SettlementRequest[] = [
  { txRef: 'TALIA-BIG-5000-VERIFIED', toAddress: 'did:idif:ada-okoye', token: 'BIG', amount: 5000, memo: 'AquaLoop campaign pledge' },
  { txRef: 'BIG-TX-390-VERIFIED', toAddress: 'did:idif:ben-iro', token: 'BIG', amount: 390, memo: 'AquaLoop worklog payout' },
  { txRef: 'NIMBUS-SUB-VERIFIED', toAddress: 'did:idif:nimbusworks', token: 'USD', amount: 250, memo: 'Business subscription' },
  { txRef: 'GREENWAVE-TALIA-200', toAddress: 'did:idif:priya-sharma', token: 'BIG', amount: 200, memo: 'GreenWave pledge' },
  { txRef: 'SOLAR-TALIA-15000', toAddress: 'did:idif:neelesh-chaudhary', token: 'BIG', amount: 15000, memo: 'SolarStream pledge' },
];

const FAILURE_MESSAGES: Record<SettlementFailureReason, string> = {
  none: '',
  insufficient_funds: 'Transfer failed: Insufficient funds in external wallet.',
  timeout: 'Transfer timed out while awaiting confirmation.',
  wrong_amount: 'Transfer amount does not match pledge target.',
  wrong_recipient: 'Transfer sent to incorrect recipient address.',
};

export const settlementService = {
  async verify(input: SettlementRequest): Promise<SettlementResult> {
    if (isBackendLive) {
      // E2E-only settlement bypass: a deterministic txRef lets the pledge UI
      // exercise its full handoff without broadcasting a real transfer. Real
      // references still go through the chain relay below.
      if (
        process.env.EXPO_PUBLIC_E2E === '1' &&
        input.txRef.startsWith('E2E-')
      ) {
        return {
          settled: true,
          verifiedAt: new Date().toISOString(),
          txRef: input.txRef,
        };
      }
      // Ask the chain relay about the referenced transfer. This proves the tx
      // exists and is confirmed; the indexer's reconciliation pass performs the
      // authoritative UTXO/amount/recipient check server-side.
      try {
        const status = await chainTransactionStatus(input.txRef);
        const confirmed = String(status.status ?? '').toLowerCase() === 'confirmed';
        return confirmed
          ? { settled: true, verifiedAt: new Date().toISOString(), txRef: input.txRef }
          : { settled: false, pending: false, reason: 'The transfer is not confirmed on chain yet.', txRef: input.txRef };
      } catch (error) {
        return {
          settled: false,
          pending: false,
          reason: error instanceof Error ? error.message : 'Could not verify the transfer on chain.',
          txRef: input.txRef,
        };
      }
    }

    await mockDelay(null, 350, 750);
    const settings = useSettingsStore.getState();

    if (settings.simulateFailure) {
      const code = settings.settlementFailureReason !== 'none' ? settings.settlementFailureReason : undefined;
      const reason = (code && FAILURE_MESSAGES[code]) || 'Verification was interrupted by the configured simulator failure.';
      return { settled: false, pending: false, reason, txRef: input.txRef, failureCode: code };
    }

    if (settings.settlementFailureReason !== 'none') {
      const reason = FAILURE_MESSAGES[settings.settlementFailureReason];
      return { settled: false, pending: false, reason, txRef: input.txRef, failureCode: settings.settlementFailureReason };
    }

    // Special test txRef prefix failure triggers
    if (input.txRef.startsWith('FAIL-')) {
      if (input.txRef.includes('AMOUNT')) {
        return { settled: false, pending: false, reason: FAILURE_MESSAGES.wrong_amount, txRef: input.txRef, failureCode: 'wrong_amount' };
      }
      if (input.txRef.includes('MEMO') || input.txRef.includes('RECIPIENT')) {
        return { settled: false, pending: false, reason: FAILURE_MESSAGES.wrong_recipient, txRef: input.txRef, failureCode: 'wrong_recipient' };
      }
      return { settled: false, pending: false, reason: 'No matching confirmed wallet transfer was found.', txRef: input.txRef };
    }

    const match = fixtures.some(
      (f) =>
        f.txRef === input.txRef &&
        (!f.toAddress || f.toAddress === input.toAddress) &&
        f.token === input.token &&
        f.amount === input.amount
    );

    // If txRef was newly generated for an active session, accept unless explicitly failing
    const isGeneratedRef = input.txRef.startsWith('IDIF-') || input.txRef.startsWith('PLG-') || match;

    if (isGeneratedRef) {
      return { settled: true, verifiedAt: new Date().toISOString(), txRef: input.txRef };
    }

    return { settled: false, pending: false, reason: 'No matching confirmed wallet transfer was found.', txRef: input.txRef };
  },

  addFixture(fixture: SettlementRequest) {
    fixtures.push(fixture);
  },
};
