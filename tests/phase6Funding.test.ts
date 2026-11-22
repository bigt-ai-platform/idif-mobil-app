import { validateRecord } from '@/domain/validators';
import { buildState, maskSupporter } from '@/domain/projectors';
import { seedLedger, seedDids, seedIds } from '@/data/seedLedger';
import { settlementService } from '@/services/settlementService';
import { useSettingsStore } from '@/store/settingsStore';
import { fastForward, resetClock, getDaysLeft, isPastDeadline } from '@/utils/clock';
import { formatProgress, formatCurrency } from '@/utils/format';
import type { SignedRecord } from '@/types/records';

function mockRecord<T extends SignedRecord['type']>(
  type: T,
  from: string,
  to: string,
  payload: SignedRecord<T>['payload'],
  status: 'pending' | 'confirmed' = 'confirmed'
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    payload,
    ts: new Date().toISOString(),
    sig: 'sig-test',
    sigScheme: 'mldsa-mock',
    txid: `tx-test-${Math.random().toString(36).slice(2)}`,
    status,
    final: status === 'confirmed',
  } as SignedRecord<T>;
}

describe('Phase 6 Funding Validators & Domain Rules', () => {
  afterEach(() => {
    resetClock();
    useSettingsStore.setState({ simulateFailure: false, settlementFailureReason: 'none' });
  });

  it('rejects campaign creation if creator is not the project owner', () => {
    const campaign = mockRecord('campaign', seedDids.ben, 'camp-new', {
      projectId: seedIds.projectId, // Ada is owner
      title: 'Ben takes over project',
      model: 'reward',
      goal: 10000,
      currency: 'BIG',
      valueUsd: 5000,
      deadline: '2026-11-15T00:00:00.000Z',
      termsCid: 'cid:terms',
      status: 'open',
    });
    const res = validateRecord(campaign, { records: seedLedger });
    expect(res).toMatchObject({ ok: false, reason: expect.stringContaining('Only the project owner') });
  });

  it('rejects campaign creation with deadline outside MIN_CAMPAIGN_DAYS / MAX_CAMPAIGN_DAYS range', () => {
    const tooShortDeadline = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(); // 2 days
    const campShort = mockRecord('campaign', seedDids.ada, 'camp-short', {
      projectId: seedIds.projectId,
      title: 'Short campaign',
      model: 'reward',
      goal: 10000,
      currency: 'BIG',
      valueUsd: 5000,
      deadline: tooShortDeadline,
      termsCid: 'cid:terms',
      status: 'open',
    });
    expect(validateRecord(campShort, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('must be between'),
    });
  });

  it('rejects a second open campaign for the same project', () => {
    const secondOpen = mockRecord('campaign', seedDids.ada, 'camp-second', {
      projectId: seedIds.projectId,
      title: 'Second campaign',
      model: 'reward',
      goal: 10000,
      currency: 'BIG',
      valueUsd: 5000,
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      termsCid: 'cid:terms',
      status: 'open',
      story: 'This is a valid long story describing the second campaign attempt in detail.',
    });
    // AquaLoop already has an open campaign on seedIds.projectId
    expect(validateRecord(secondOpen, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('already has an open campaign'),
    });
  });

  it('rejects milestone total exceeding campaign goal', () => {
    const excessMilestone = mockRecord('campaign-milestone', seedDids.ada, seedIds.campaignId, {
      campaignId: seedIds.campaignId,
      index: 5,
      title: 'Excess Milestone',
      amount: 150000, // Goal is 120,000
      status: 'open',
    });
    expect(validateRecord(excessMilestone, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('cannot exceed campaign goal'),
    });
  });

  it('blocks creator from pledging to their own campaign', () => {
    const ownPledge = mockRecord('pledge', seedDids.ada, seedIds.campaignId, {
      campaignId: seedIds.campaignId,
      amount: 500,
      currency: 'BIG',
      txRef: 'OWN-PLEDGE-REF',
      anon: false,
      settlementVerified: false,
    });
    expect(validateRecord(ownPledge, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('cannot pledge to your own campaign'),
    });
  });

  it('rejects pledge with duplicate txRef', () => {
    const dupPledge = mockRecord('pledge', seedDids.ben, seedIds.campaignId, {
      campaignId: seedIds.campaignId,
      amount: 500,
      currency: 'BIG',
      txRef: 'TALIA-BIG-5000-VERIFIED', // Already confirmed in seedLedger
      anon: false,
      settlementVerified: false,
    });
    expect(validateRecord(dupPledge, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('has already been used'),
    });
  });

  it('rejects escrow status when ESCROW_ENABLED is false', () => {
    const approvedMilestone = mockRecord('campaign-milestone', seedDids.ada, seedIds.campaignId, {
      campaignId: seedIds.campaignId,
      index: 1,
      title: 'Field test',
      amount: 20000,
      status: 'approved',
    });
    expect(validateRecord(approvedMilestone, { records: seedLedger })).toMatchObject({
      ok: false,
      reason: expect.stringContaining('Escrow is not enabled'),
    });
  });
});

describe('Phase 6 Projectors, Masking & Clock Fast-Forward', () => {
  it('excludes pending pledges from raised total and backers count', () => {
    const state = buildState(seedLedger);
    const aqualoop = state.campaigns.find((c) => c.id === seedIds.campaignId);
    expect(aqualoop?.raised).toBe(5000);
    expect(aqualoop?.pending).toBe(1000);
    expect(aqualoop?.backersCount).toBe(1); // Talia only
  });

  it('correctly masks anonymous supporters based on viewer persona', () => {
    // Talia is pledger
    expect(maskSupporter(seedDids.talia, true, seedDids.talia)).toBe(seedDids.talia); // Pledger sees own DID
    expect(maskSupporter(seedDids.talia, true, seedDids.ada)).toBe('Anonymous'); // Creator sees Anonymous
    expect(maskSupporter(seedDids.talia, true, seedDids.ben)).toBe('Anonymous'); // Other users see Anonymous
    expect(maskSupporter(seedDids.talia, false, seedDids.ada)).toBe(seedDids.talia); // Non-anon is visible to all
  });

  it('derives closed-reached and closed-missed states correctly after clock fast-forward', () => {
    // Fast-forward 10 days past all 2-day/4-day deadlines
    fastForward(10);
    const state = buildState(seedLedger);
    const solarPilot = state.campaigns.find((c) => c.id === seedIds.campaignId4);
    expect(solarPilot?.isExpired).toBe(true);
    expect(solarPilot?.status).toBe('closed');
    // SolarPilot had 19,000 / 20,000 raised, so missed
    expect(solarPilot?.closedReason).toBe('missed');
    resetClock();
  });

  it('generates backer notifications for campaign updates', () => {
    const state = buildState(seedLedger);
    // AquaLoop has verified backer Talia and 3 updates
    const taliaUpdateNotifications = state.notifications.filter(
      (n) => n.forDid === seedDids.talia && n.type === 'campaign-update'
    );
    expect(taliaUpdateNotifications.length).toBe(3);
  });
});

describe('Settlement Service Fixtures & Reasons', () => {
  it('supports configurable settlement failure reasons', async () => {
    useSettingsStore.setState({ settlementFailureReason: 'insufficient_funds' });
    const res = await settlementService.verify({
      txRef: 'ANY-REF',
      toAddress: seedDids.ada,
      token: 'BIG',
      amount: 100,
      memo: 'memo',
    });
    expect(res.settled).toBe(false);
    expect((res as any).failureCode).toBe('insufficient_funds');

    useSettingsStore.setState({ settlementFailureReason: 'timeout' });
    const res2 = await settlementService.verify({
      txRef: 'ANY-REF',
      toAddress: seedDids.ada,
      token: 'BIG',
      amount: 100,
      memo: 'memo',
    });
    expect(res2.settled).toBe(false);
    expect((res2 as any).failureCode).toBe('timeout');
  });

  it('formats progress and currency correctly', () => {
    expect(formatProgress(50, 100)).toBe(50);
    expect(formatProgress(120, 100)).toBe(100);
    expect(formatCurrency(1000, 'en-US', 'USD')).toContain('1,000');
  });
});
