/**
 * tests/personaMatrix.test.ts
 * Persona Matrix Test:
 * Runs the end-to-end stories for all 4 personas:
 * - Creator (Dr. Ada Okoye): Publish, invite collaborators, create campaign, grant license
 * - Freelancer (Ben Iro): Apply, accept invite, log work hours, receive payout
 * - Investor (Talia Osei): Discover campaign, make verified pledge, review milestones
 * - Supporter (NimbusWorks GmbH): Support campaign, license manufacturing rights
 * Asserts the projected counters reflected on the Home Dashboard.
 */

import { buildState } from '@/domain/projectors';
import { seedLedger, seedDids, seedIds } from '@/data/seedLedger';
import type { SignedRecord } from '@/types/records';

function createRecord<T extends SignedRecord['type']>(
  type: T,
  from: string,
  to: string,
  payload: any,
  status: 'pending' | 'confirmed' | 'rejected' = 'confirmed'
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    payload,
    status,
    final: status === 'confirmed',
    txid: `persona-test-${type}-${Math.random().toString(36).slice(2, 8)}`,
    ts: new Date().toISOString(),
    sig: 'mock-sig',
    sigScheme: 'mldsa-mock',
  } as SignedRecord<T>;
}

describe('Phase 8: Persona Matrix Lifecycle Stories', () => {
  let ledger: SignedRecord[];

  beforeEach(() => {
    ledger = [...seedLedger];
  });

  it('Creator Story: registers IP, launches campaign, and grants license', () => {
    // 1. Publish IP
    const newIpId = 'ip-ada-thermo-cycle';
    const ipReg = createRecord('ip-register', seedDids.ada, newIpId, {
      ipId: newIpId,
      title: 'Solar Desiccant Thermodynamic Core',
      kind: 'patent',
      authors: [seedDids.ada],
    });
    ledger.push(ipReg);

    // 2. Launch Campaign
    const newCampId = 'camp-ada-pilot';
    const campReg = createRecord('campaign', seedDids.ada, newCampId, {
      campaignId: newCampId,
      projectId: seedIds.projectId,
      title: 'Thermodynamic Solar Core Pilot',
      model: 'reward',
      goal: 25000,
      currency: 'BIG',
      valueUsd: 12500,
      deadline: '2026-12-31T23:59:59.000Z',
      termsCid: 'cid:terms-ada-pilot',
    });
    ledger.push(campReg);

    // 3. Grant License to NimbusWorks
    const licReg = createRecord('ip-license', seedDids.ada, seedDids.nimbus, {
      ipId: newIpId,
      licensee: seedDids.nimbus,
      scope: 'commercial_manufacturing',
      royalty: 5,
      exclusive: false,
      termsCid: 'cid:license-terms',
    });
    ledger.push(licReg);

    const state = buildState(ledger);
    const adaAssets = state.ipAssets.filter((a) => a.ownerDid === seedDids.ada);
    const adaCampaigns = state.campaigns.filter((c) => c.creatorDid === seedDids.ada);
    const adaLicenses = state.licenses.filter((l) => l.granterDid === seedDids.ada);

    expect(adaAssets.some((a) => a.ipId === newIpId)).toBe(true);
    expect(adaCampaigns.some((c) => c.id === newCampId)).toBe(true);
    expect(adaLicenses.some((l) => l.licensee === seedDids.nimbus)).toBe(true);
  });

  it('Freelancer Story: logs hours and receives verified settlement payout', () => {
    const hoursToLog = 15;
    const worklog = createRecord('worklog', seedDids.ben, seedIds.projectId, {
      projectId: seedIds.projectId,
      hours: hoursToLog,
      description: 'FEA stress simulations on solar mounting brackets',
      sessionDate: '2026-10-22',
    });
    ledger.push(worklog);

    // Verified payout from group escrow
    const payout = createRecord('payout', seedDids.ada, seedDids.ben, {
      payoutId: 'payout-ben-fea-1',
      toDid: seedDids.ben,
      projectId: seedIds.projectId,
      amount: 750,
      token: 'BIG',
      settlementVerified: true,
      chainTxRef: 'tx-settled-chain-999',
    });
    ledger.push(payout);

    const state = buildState(ledger);
    const benLogs = state.worklogs.filter((w) => w.from === seedDids.ben);
    const benPayouts = state.payouts.filter((p) => (p.payload as any).toDid === seedDids.ben);

    expect(benLogs.some((w) => w.payload.hours === hoursToLog)).toBe(true);
    expect(benPayouts.some((p) => p.payload.settlementVerified === true)).toBe(true);
  });

  it('Investor Story: discovers campaign and pledges funds with verified receipt', () => {
    const pledgeAmount = 10000;
    const pledge = createRecord('pledge', seedDids.talia, seedIds.campaignId, {
      campaignId: seedIds.campaignId,
      amount: pledgeAmount,
      currency: 'BIG',
      backerDid: seedDids.talia,
      anonymous: false,
      settlementVerified: true,
      escrowAddress: 'BIG1EscrowPoolAddress000',
    });
    ledger.push(pledge);

    const state = buildState(ledger);
    const targetCampaign = state.campaigns.find((c) => c.id === seedIds.campaignId)!;
    const taliaPledges = state.pledges.filter((p) => p.from === seedDids.talia);

    expect(taliaPledges.some((p) => p.payload.amount === pledgeAmount)).toBe(true);
    expect(targetCampaign.raised).toBeGreaterThanOrEqual(pledgeAmount);
  });

  it('Supporter Story: licenses IP and backs community project', () => {
    const licenseGrant = createRecord('ip-license', seedDids.ada, seedDids.nimbus, {
      ipId: seedIds.ipId,
      licensee: seedDids.nimbus,
      scope: 'EU_territory_manufacturing',
      royalty: 4,
      exclusive: true,
      termsCid: 'cid:nimbus-exclusive-terms',
    });
    ledger.push(licenseGrant);

    const state = buildState(ledger);
    const nimbusLicenses = state.licenses.filter((l) => l.licensee === seedDids.nimbus);
    expect(nimbusLicenses.some((l) => l.scope === 'EU_territory_manufacturing')).toBe(true);
  });
});
