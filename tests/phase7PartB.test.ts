import { validateRecord } from '@/domain/validators';
import { buildState } from '@/domain/projectors';
import { seedLedger, seedDids } from '@/data/seedLedger';
import type { SignedRecord } from '@/types/records';
import { getEntitlements, nextPeriodEnd } from '@/utils/entitlements';
import { PLANS, SYSTEM_ISSUER_DID } from '@/constants/config';
import { walletReadService } from '@/services/walletReadService';
import { fastForward, resetClock } from '@/utils/clock';

function candidate<T extends SignedRecord['type']>(
  type: T,
  from: string,
  to: string,
  payload: SignedRecord<T>['payload']
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    payload,
    ts: new Date().toISOString(),
    sig: 'test-sig',
    sigScheme: 'mldsa-mock',
    txid: `test-${type}-${Math.random().toString(36).slice(2)}`,
    status: 'confirmed',
    final: true,
  } as SignedRecord<T>;
}

describe('Phase 7 Part B: Validators, Entitlements & Wallet', () => {
  afterEach(() => {
    resetClock();
  });

  describe('KYC Attestation Validator', () => {
    it('accepts KYC attestation from SYSTEM_ISSUER_DID with future expiry', () => {
      const rec = candidate('kyc-attestation', SYSTEM_ISSUER_DID, seedDids.ben, {
        tier: 'basic',
        issuer: SYSTEM_ISSUER_DID,
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        attestationHash: '0xabc123',
      });
      expect(validateRecord(rec, { records: seedLedger })).toEqual({ ok: true });
    });

    it('rejects KYC attestation issued by an unauthorized non-system DID', () => {
      const rec = candidate('kyc-attestation', seedDids.ada, seedDids.ben, {
        tier: 'basic',
        issuer: seedDids.ada,
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        attestationHash: '0xabc123',
      });
      const res = validateRecord(rec, { records: seedLedger });
      expect(res.ok).toBe(false);
      expect((res as any).reason).toContain('system issuer');
    });

    it('rejects KYC attestation with past expiration date', () => {
      const rec = candidate('kyc-attestation', SYSTEM_ISSUER_DID, seedDids.ben, {
        tier: 'basic',
        issuer: SYSTEM_ISSUER_DID,
        expiresAt: new Date(Date.now() - 10000).toISOString(),
        attestationHash: '0xabc123',
      });
      const res = validateRecord(rec, { records: seedLedger });
      expect(res.ok).toBe(false);
      expect((res as any).reason).toContain('future');
    });
  });

  describe('Subscription Validator & Entitlements', () => {
    it('calculates correct periodEnd for monthly and yearly', () => {
      const monthEnd = nextPeriodEnd('monthly');
      const yearEnd = nextPeriodEnd('yearly');
      expect(Date.parse(monthEnd)).toBeGreaterThan(Date.now());
      expect(Date.parse(yearEnd)).toBeGreaterThan(Date.parse(monthEnd));
    });

    it('returns Free plan entitlements for user with no subscriptions', () => {
      const ent = getEntitlements([], 'did:idif:unsubscribed-user');
      expect(ent.tier).toBe('Free');
      expect(ent.storageQuotaGb).toBe(1);
      expect(ent.canCreateCampaign).toBe(false);
      expect(ent.premiumMatching).toBe(false);
      expect(ent.isExpired).toBe(false);
    });

    it('returns active plan entitlements for subscribed user', () => {
      const sub = candidate('subscription', seedDids.ada, 'platform', {
        subscriber: seedDids.ada,
        tier: 'Creator',
        billing: 'monthly',
        periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        txRef: '0x12345678',
        status: 'active',
      });
      const ent = getEntitlements([sub], seedDids.ada);
      expect(ent.tier).toBe('Creator');
      expect(ent.storageQuotaGb).toBe(PLANS.Creator.storageQuotaGb);
      expect(ent.canCreateCampaign).toBe(true);
      expect(ent.premiumMatching).toBe(true);
      expect(ent.isExpired).toBe(false);
    });

    it('detects expired subscription when virtual clock is fast-forwarded', () => {
      const sub = candidate('subscription', seedDids.ada, 'platform', {
        subscriber: seedDids.ada,
        tier: 'Creator',
        billing: 'monthly',
        periodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        txRef: '0x12345678',
        status: 'active',
      });

      // Before fast-forward: active
      let ent = getEntitlements([sub], seedDids.ada);
      expect(ent.isExpired).toBe(false);

      // Fast-forward 20 days
      fastForward(20);

      // After fast-forward: expired
      ent = getEntitlements([sub], seedDids.ada);
      expect(ent.isExpired).toBe(true);
      expect(ent.storageQuotaGb).toBe(1); // falls back to free
    });
  });

  describe('Payment Request Validator & Projector', () => {
    it('accepts valid payment request with positive amount and future due date', () => {
      const rec = candidate('payment-request', seedDids.ada, seedDids.ben, {
        requestId: 'req-test-1',
        to: seedDids.ben,
        amount: 250,
        token: 'BIG',
        memo: 'Design consultation',
        due: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'open',
      });
      expect(validateRecord(rec, { records: seedLedger })).toEqual({ ok: true });
    });

    it('rejects payment request with non-positive amount', () => {
      const rec = candidate('payment-request', seedDids.ada, seedDids.ben, {
        requestId: 'req-test-2',
        to: seedDids.ben,
        amount: 0,
        token: 'BIG',
        memo: 'Invalid',
        due: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'open',
      });
      const res = validateRecord(rec, { records: seedLedger });
      expect(res.ok).toBe(false);
      expect((res as any).reason).toContain('greater than zero');
    });

    it('projects payment requests into IDIF state', () => {
      const rec = candidate('payment-request', seedDids.ada, seedDids.ben, {
        requestId: 'req-proj-1',
        to: seedDids.ben,
        amount: 150,
        token: 'BIG',
        memo: 'Project review',
        due: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'open',
      });
      const state = buildState([...seedLedger, rec]);
      const found = state.paymentRequests.find((pr) => pr.id === 'req-proj-1');
      expect(found).toBeDefined();
      expect(found?.amount).toBe(150);
      expect(found?.fromDid).toBe(seedDids.ada);
      expect(found?.to).toBe(seedDids.ben);
    });
  });

  describe('Wallet Read Service', () => {
    it('derives persona wallet balances and project tokens', async () => {
      const adaWallet = await walletReadService.getWallet(seedDids.ada);
      expect(adaWallet.address).toBe(seedDids.ada);
      expect(adaWallet.totalBig).toBeGreaterThan(0);
      expect(adaWallet.totalUsd).toBeGreaterThan(0);

      const taliaWallet = await walletReadService.getWallet(seedDids.talia);
      expect(Array.isArray(taliaWallet.projectTokens)).toBe(true);
      expect(taliaWallet.projectTokens.length).toBeGreaterThan(0);
    });

    it('provides fallback balance for unknown persona', async () => {
      const unknownWallet = await walletReadService.getWallet('did:idif:unknown');
      expect(unknownWallet.totalBig).toBe(0);
      expect(unknownWallet.totalUsd).toBe(0);
      expect(unknownWallet.projectTokens).toHaveLength(0);
    });
  });
});
