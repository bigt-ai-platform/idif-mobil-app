import { validateRecord } from '@/domain/validators';
import { buildState } from '@/domain/projectors';
import { seedLedger, seedDids, seedIds } from '@/data/seedLedger';
import type { SignedRecord } from '@/types/records';
import { executeSearch } from '@/utils/search';
import { getEntitlements } from '@/utils/entitlements';
import { PLANS } from '@/constants/config';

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
    status: 'pending',
    final: false,
  } as SignedRecord<T>;
}

describe('Phase 7 Part A: Validators', () => {
  describe('post-anchor validator', () => {
    it('allows valid post from profile owner', () => {
      const validPost = candidate('post-anchor', seedDids.ada, 'post-1', {
        postId: 'post-1',
        body: 'Hello decentralized world of IP!',
      });
      expect(validateRecord(validPost, { records: seedLedger })).toEqual({ ok: true });
    });

    it('rejects post exceeding 5000 characters or empty body', () => {
      const emptyPost = candidate('post-anchor', seedDids.ada, 'post-2', {
        postId: 'post-2',
        body: '',
      });
      expect(validateRecord(emptyPost, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('between 1 and 5000'),
      });

      const hugePost = candidate('post-anchor', seedDids.ada, 'post-3', {
        postId: 'post-3',
        body: 'a'.repeat(5001),
      });
      expect(validateRecord(hugePost, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('between 1 and 5000'),
      });
    });

    it('rejects post linking to an idea not owned by author', () => {
      // Ben tries to link Ada's AquaLoop patent
      const invalidLink = candidate('post-anchor', seedDids.ben, 'post-4', {
        postId: 'post-4',
        body: 'Look at this awesome patent!',
        linkedIpId: seedIds.ipId,
      });
      expect(validateRecord(invalidLink, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('only link an IP idea that you own'),
      });

      // Ada links her own patent
      const validLink = candidate('post-anchor', seedDids.ada, 'post-5', {
        postId: 'post-5',
        body: 'AquaLoop is officially published.',
        linkedIpId: seedIds.ipId,
      });
      expect(validateRecord(validLink, { records: seedLedger })).toEqual({ ok: true });
    });
  });

  describe('ip-license validator', () => {
    it('allows IP owner to grant and revoke license', () => {
      const grant = candidate('ip-license', seedDids.ada, seedIds.ipId, {
        ipId: seedIds.ipId,
        licensee: seedDids.ben,
        termsCid: 'cid:terms',
        scope: 'North America',
        royalty: 5.0,
        exclusive: false,
        status: 'active',
      });
      expect(validateRecord(grant, { records: seedLedger })).toEqual({ ok: true });

      const revoke = candidate('ip-license', seedDids.ada, seedIds.ipId, {
        ...grant.payload,
        status: 'revoked',
      });
      const ledgerWithGrant = [...seedLedger, { ...grant, status: 'confirmed' as const, final: true }];
      expect(validateRecord(revoke, { records: ledgerWithGrant })).toEqual({ ok: true });
    });

    it('rejects non-owner granting license', () => {
      const nonOwnerGrant = candidate('ip-license', seedDids.ben, seedIds.ipId, {
        ipId: seedIds.ipId,
        licensee: seedDids.talia,
        termsCid: 'cid:terms',
        scope: 'Global',
        royalty: 2.0,
        exclusive: false,
        status: 'active',
      });
      expect(validateRecord(nonOwnerGrant, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('current IP owner'),
      });
    });

    it('rejects conflict when active exclusive license exists', () => {
      const exclusiveGrant = {
        ...candidate('ip-license', seedDids.ada, seedIds.ipId, {
          ipId: seedIds.ipId,
          licensee: seedDids.nimbus,
          termsCid: 'cid:exclusive-terms',
          scope: 'EU manufacturing',
          royalty: 10,
          exclusive: true,
          status: 'active',
        }),
        status: 'confirmed' as const,
        final: true,
      };

      const ledgerWithExclusive = [...seedLedger, exclusiveGrant];
      const conflictGrant = candidate('ip-license', seedDids.ada, seedIds.ipId, {
        ipId: seedIds.ipId,
        licensee: seedDids.ben,
        termsCid: 'cid:new-terms',
        scope: 'EU manufacturing',
        royalty: 5,
        exclusive: false,
        status: 'active',
      });

      expect(validateRecord(conflictGrant, { records: ledgerWithExclusive })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('active exclusive license'),
      });
    });
  });

  describe('ip-transfer validator', () => {
    it('rejects non-owner transfer and self-transfer', () => {
      const nonOwner = candidate('ip-transfer', seedDids.ben, seedIds.ipId, {
        ipId: seedIds.ipId,
        newOwner: seedDids.talia,
      });
      expect(validateRecord(nonOwner, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('current IP owner'),
      });

      const selfTransfer = candidate('ip-transfer', seedDids.ada, seedIds.ipId, {
        ipId: seedIds.ipId,
        newOwner: seedDids.ada,
      });
      expect(validateRecord(selfTransfer, { records: seedLedger })).toMatchObject({
        ok: false,
        reason: expect.stringContaining('Cannot transfer to yourself'),
      });
    });
  });
});

describe('Phase 7 Part A: Projectors & Search Visibility', () => {
  it('projects current owner by IP asset and updates upon confirmed transfer', () => {
    const initialState = buildState(seedLedger);
    expect(initialState.currentOwnerByIpId[seedIds.ipId]).toBe(seedDids.ada);

    // Add confirmed transfer to Ben
    const confirmedTransfer = {
      ...candidate('ip-transfer', seedDids.ada, seedIds.ipId, {
        ipId: seedIds.ipId,
        newOwner: seedDids.ben,
      }),
      status: 'confirmed' as const,
      final: true,
    };

    const updatedState = buildState([...seedLedger, confirmedTransfer]);
    expect(updatedState.currentOwnerByIpId[seedIds.ipId]).toBe(seedDids.ben);
  });

  it('filters private projects from search for non-members (Talia cannot see private project)', () => {
    const privateProject = {
      ...candidate('project', seedDids.ada, 'proj-secret', {
        groupId: 'a'.repeat(64),
        title: 'Secret Stealth AI Project',
        stage: 'prototype',
        visibility: 'private',
        summaryCid: 'cid:secret',
      }),
      status: 'confirmed' as const,
      final: true,
    };

    const stateWithPrivate = buildState([...seedLedger, privateProject]);

    // Ada (owner) searches
    const adaResults = executeSearch('secret', stateWithPrivate, seedDids.ada);
    expect(adaResults.projects.some((p) => p.title.includes('Secret Stealth'))).toBe(true);

    // Talia (non-member) searches
    const taliaResults = executeSearch('secret', stateWithPrivate, seedDids.talia);
    expect(taliaResults.projects.some((p) => p.title.includes('Secret Stealth'))).toBe(false);
  });

  it('correctly derives entitlements for active subscription', () => {
    const activeSub = candidate('subscription', seedDids.ada, 'sub-ada', {
      subscriber: seedDids.ada,
      tier: 'Business',
      billing: 'monthly',
      periodEnd: new Date(Date.now() + 20 * 86400000).toISOString(),
      txRef: 'tx-ref-1',
      status: 'active',
    });
    activeSub.status = 'confirmed';

    const entitlements = getEntitlements([activeSub]);
    expect(entitlements.isActive).toBe(true);
    expect(entitlements.plan.name).toBe('Business');
    expect(entitlements.storageQuotaGb).toBe(PLANS.Business.storageQuotaGb);
    expect(entitlements.canCreateCampaign).toBe(true);
  });
});
