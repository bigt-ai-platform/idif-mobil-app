import { validateRecord } from '@/domain/validators';
import { seedLedger, seedDids, seedIds } from '@/data/seedLedger';
import type { SignedRecord } from '@/types/records';
const byTx = (id: string) => seedLedger.find((r) => r.txid === id)!;
function candidate<T extends SignedRecord['type']>(type: T, from: string, to: string, payload: SignedRecord<T>['payload']): SignedRecord<T> {
  return { type, from, to, payload, ts: new Date().toISOString(), sig: 'test-sig', sigScheme: 'mldsa-mock', txid: `test-${type}`, status: 'pending', final: false } as SignedRecord<T>;
}
describe('validateRecord', () => {
  it('allows IP owner license and rejects non-owner license or transfer', () => {
    const valid = candidate('ip-license', seedDids.ada, seedIds.ipId, { ipId: seedIds.ipId, licensee: seedDids.nimbus, termsCid: 'cid:terms', scope: 'EU', royalty: 4.5, exclusive: false, status: 'active' });
    const invalid = candidate('ip-transfer', seedDids.ben, seedIds.ipId, { ipId: seedIds.ipId, newOwner: seedDids.ben });
    expect(validateRecord(valid, { records: seedLedger })).toEqual({ ok: true });
    const ownerTransfer = candidate('ip-transfer', seedDids.ada, seedIds.ipId, { ipId: seedIds.ipId, newOwner: seedDids.ben });
    expect(validateRecord(ownerTransfer, { records: seedLedger })).toEqual({ ok: true });
    expect(validateRecord(invalid, { records: seedLedger })).toMatchObject({ ok: false, reason: expect.stringContaining('current IP owner') });
    const nonOwnerLicense = candidate('ip-license', seedDids.ben, seedIds.ipId, { ipId: seedIds.ipId, licensee: seedDids.nimbus, termsCid: 'cid:terms', scope: 'EU', royalty: 4.5, exclusive: false, status: 'active' });
    expect(validateRecord(nonOwnerLicense, { records: seedLedger })).toMatchObject({ ok: false, reason: expect.stringContaining('current IP owner') });
  });
  it('requires active project membership for worklogs', () => {
    const payload = { projectId: seedIds.projectId, hours: 2, desc: 'CAD work', periodStart: '2026-10-01', periodEnd: '2026-10-02', status: 'submitted' as const, memberDid: seedDids.ben };
    expect(validateRecord(candidate('worklog', seedDids.ben, seedIds.projectId, payload), { records: seedLedger })).toEqual({ ok: true });
    expect(validateRecord(candidate('worklog', seedDids.attacker, seedIds.projectId, { ...payload, memberDid: seedDids.attacker }), { records: seedLedger })).toMatchObject({ ok: false });
  });
  it('allows project owner payout and rejects non-owner payout', () => {
    const payload = { projectId: seedIds.projectId, toDid: seedDids.ben, amount: 20, token: 'BIG', worklogIds: [], txRef: 'x', settlementVerified: true };
    expect(validateRecord(candidate('payout', seedDids.ada, seedDids.ben, payload), { records: seedLedger })).toEqual({ ok: true });
    expect(validateRecord(candidate('payout', seedDids.ben, seedDids.ben, payload), { records: seedLedger })).toMatchObject({ ok: false });
  });
  it('requires a positive pledge and an open, unexpired campaign', () => {
    const good = candidate('pledge', seedDids.talia, seedIds.campaignId, { campaignId: seedIds.campaignId, amount: 1, currency: 'BIG', txRef: 'new-ref', anon: false, settlementVerified: false });
    expect(validateRecord(good, { records: seedLedger })).toEqual({ ok: true });
    expect(validateRecord(candidate('pledge', seedDids.talia, seedIds.campaignId, { ...good.payload, amount: 0 }), { records: seedLedger })).toMatchObject({ ok: false, reason: expect.stringContaining('greater than zero') });
    const expired = { ...candidate('campaign', seedDids.ada, 'expired', { projectId: seedIds.projectId, title: 'Expired', model: 'reward', goal: 1, currency: 'BIG', valueUsd: 1, deadline: '2020-01-01T00:00:00.000Z', termsCid: 'cid:terms', status: 'open' }), status: 'confirmed' as const, final: true };
    expect(validateRecord(candidate('pledge', seedDids.talia, 'expired', { ...good.payload, campaignId: 'expired' }), { records: [...seedLedger, expired] })).toMatchObject({ ok: false, reason: expect.stringContaining('open, unexpired') });
  });
  it('requires valid KYC for equity pledges', () => {
    const equityCampaign = { ...candidate('campaign', seedDids.ada, 'equity-campaign', { projectId: seedIds.projectId, title: 'Equity', model: 'public-equity', goal: 100, currency: 'BIG', valueUsd: 50, deadline: '2027-01-01T00:00:00.000Z', termsCid: 'cid:terms', status: 'open' }), status: 'confirmed' as const, final: true };
    const pledge = candidate('pledge', seedDids.ben, 'equity-campaign', { campaignId: 'equity-campaign', amount: 100, currency: 'BIG', txRef: 'ref', anon: false, settlementVerified: false });
    expect(validateRecord(pledge, { records: [...seedLedger, equityCampaign] })).toMatchObject({ ok: false, reason: expect.stringContaining('KYC') });
    const attested = candidate('pledge', seedDids.talia, 'equity-campaign', { ...pledge.payload, campaignId: 'equity-campaign' });
    expect(validateRecord(attested, { records: [...seedLedger, equityCampaign] })).toEqual({ ok: true });
  });
  it('validates 32-hex ipId and 64-hex groupId', () => {
    const ip = candidate('ip-register', seedDids.ada, 'bad', { ipId: 'bad', title: 'x', abstractCid: 'a', docCid: 'd', docHash: 'h', kind: 'patent', authors: [], license: 'proprietary', jurisdictions: [] });
    const group = candidate('project', seedDids.ada, 'project', { groupId: 'bad', title: 'x', stage: 'idea', visibility: 'private', summaryCid: 's' });
    expect(validateRecord(ip, { records: seedLedger })).toMatchObject({ ok: false, reason: expect.stringContaining('32 hexadecimal') });
    expect(validateRecord(group, { records: seedLedger })).toMatchObject({ ok: false, reason: expect.stringContaining('64 hexadecimal') });
  });
});
