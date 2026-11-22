import type { RecordType, SignedRecord } from '@/types/records';
import { SYSTEM_ISSUER_DID } from '@/constants/config';

const now = '2026-10-09T12:00:00.000Z';
const twodays = '2026-10-15T12:00:00.000Z'; // 2 days from now seed date
const dids = {
  ada: 'did:idif:ada-okoye',
  ben: 'did:idif:ben-iro',
  talia: 'did:idif:talia-osei',
  nimbus: 'did:idif:nimbusworks',
  neelesh: 'did:idif:neelesh-chaudhary',
  priya: 'did:idif:priya-sharma',
  kai: 'did:idif:kai-western',
  anon1: 'did:idif:anon-backer-1',
  anon2: 'did:idif:anon-backer-2',
  attacker: 'did:idif:unknown',
};

// Chain addresses for every persona
export const chainAddresses: Record<string, string> = {
  [dids.ada]: 'BIG1AdaOkoyeChain7f3a9b2d1e4c8f6',
  [dids.ben]: 'BIG1BenIroChain2e9d3a7c1f5b8e4d',
  [dids.talia]: 'BIG1TaliaOseiChain8c4f2b9e1d7a3c',
  [dids.nimbus]: 'BIG1NimbusWorksChain5b2a8e3d6c1f7',
  [dids.neelesh]: 'BIG1NeeleshChain9a1d4b7c2f8e5a3',
  [dids.priya]: 'BIG1PriyaChain3c8b5a2e9d1f7b4c',
  [dids.kai]: 'BIG1KaiWesternChain6f4a1b8e3d5c9b',
};

const ipId = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const ipId2 = 'b2c3d4e5f60718293a4b5c6d7e8f9001';
const ipId3 = 'c3d4e5f60718293a4b5c6d7e8f900112';
const groupId = 'a'.repeat(64);
const groupId2 = 'b'.repeat(64);
const groupId3 = 'c'.repeat(64);
const groupId4 = 'd'.repeat(64);
const groupId5 = 'e'.repeat(64);

const projectId = 'project-aqualoop';
const projectId2 = 'project-greenwave';
const projectId3 = 'project-quantumai';
const projectId4 = 'project-solarstream';
const projectId5 = 'project-biomesh';

const campaignId = 'campaign-aqualoop';
const campaignId2 = 'campaign-greenwave-free';
const campaignId3 = 'campaign-quantumai-equity';
const campaignId4 = 'campaign-solarstream-ending';
const campaignId5 = 'campaign-biomesh-closed-reached';
const campaignId6 = 'campaign-solarstream-closed-missed';

function record<T extends RecordType>(
  type: T,
  from: string,
  to: string,
  payload: Extract<SignedRecord<T>['payload'], object>,
  status: SignedRecord<T>['status'],
  txid: string,
  rejectReason?: string
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    ts: now,
    payload: payload as SignedRecord<T>['payload'],
    sig: `mldsa-mock:${txid}`,
    sigScheme: 'mldsa-mock',
    txid,
    status,
    final: status !== 'pending',
    ...(status === 'confirmed' ? { block: 19482910, confirmations: 6 } : {}),
    ...(rejectReason ? { rejectReason } : {}),
  };
}

export const seedLedger: SignedRecord[] = [
  // ── Profiles (with chainAddress in payload) ────────────────────────────────
  record('profile', dids.ada, dids.ada, { displayName: 'Dr. Ada Okoye', role: 'creator', chainAddress: chainAddresses[dids.ada] } as any, 'confirmed', 'tx-seed-profile-ada'),
  record('profile', dids.ben, dids.ben, { displayName: 'Ben Iro', role: 'freelancer', chainAddress: chainAddresses[dids.ben] } as any, 'confirmed', 'tx-seed-profile-ben'),
  record('profile', dids.talia, dids.talia, { displayName: 'Talia Osei', role: 'investor', chainAddress: chainAddresses[dids.talia] } as any, 'confirmed', 'tx-seed-profile-talia'),
  record('profile', dids.nimbus, dids.nimbus, { displayName: 'NimbusWorks GmbH', role: 'supporter', chainAddress: chainAddresses[dids.nimbus] } as any, 'confirmed', 'tx-seed-profile-nimbus'),
  record('profile', dids.neelesh, dids.neelesh, { displayName: 'Neelesh Chaudhary', role: 'creator', chainAddress: chainAddresses[dids.neelesh] } as any, 'confirmed', 'tx-seed-profile-neelesh'),
  record('profile', dids.priya, dids.priya, { displayName: 'Priya Sharma', role: 'creator', chainAddress: chainAddresses[dids.priya] } as any, 'confirmed', 'tx-seed-profile-priya'),
  record('profile', dids.kai, dids.kai, { displayName: 'Kai Western', role: 'investor', chainAddress: chainAddresses[dids.kai] } as any, 'confirmed', 'tx-seed-profile-kai'),

  // ── KYC – Talia and Priya are accredited ──────────────────────────────────
  record('kyc-attestation', dids.talia, dids.talia, { tier: 'accredited', issuer: 'IDIF Mock Attestor', expiresAt: '2027-10-09T00:00:00.000Z', attestationHash: 'sha256:kyc-attestation-talia' }, 'confirmed', 'tx-seed-kyc-talia'),
  record('kyc-attestation', dids.priya, dids.priya, { tier: 'accredited', issuer: 'IDIF Mock Attestor', expiresAt: '2027-10-09T00:00:00.000Z', attestationHash: 'sha256:kyc-attestation-priya' }, 'confirmed', 'tx-seed-kyc-priya'),

  // ── IP Registrations ──────────────────────────────────────────────────────
  record('ip-register', dids.ada, ipId, { ipId, title: 'AquaLoop atmospheric water harvester', abstractCid: 'cid:aqualoop-abstract', docCid: 'cid:aqualoop-doc-v1', docHash: 'sha256:aqualoop-v1', kind: 'patent', authors: [dids.ada, dids.ben], license: 'proprietary', jurisdictions: ['US', 'EP', 'GB', 'CN', 'IN', 'CA', 'AU', 'JP', 'KR'], version: 1, groupId }, 'confirmed', 'tx-seed-ip-aqualoop'),
  record('ip-register', dids.priya, ipId2, { ipId: ipId2, title: 'GreenWave tidal energy converter', abstractCid: 'cid:greenwave-abstract', docCid: 'cid:greenwave-doc-v1', docHash: 'sha256:greenwave-v1', kind: 'patent', authors: [dids.priya], license: 'proprietary', jurisdictions: ['US', 'EP'], version: 1, groupId: groupId2 }, 'confirmed', 'tx-seed-ip-greenwave'),
  record('ip-register', dids.priya, ipId3, { ipId: ipId3, title: 'QuantumAI distributed inference chip', abstractCid: 'cid:quantumai-abstract', docCid: 'cid:quantumai-doc-v1', docHash: 'sha256:quantumai-v1', kind: 'patent', authors: [dids.priya, dids.kai], license: 'proprietary', jurisdictions: ['US'], version: 1, groupId: groupId3 }, 'confirmed', 'tx-seed-ip-quantumai'),

  // ── Space access ──────────────────────────────────────────────────────────
  record('space-access', dids.ada, 'space-aqualoop', { spaceId: 'space-aqualoop', did: dids.ada, access: 'private' }, 'confirmed', 'tx-seed-space'),

  // ── Groups ────────────────────────────────────────────────────────────────
  record('group-create', dids.ada, groupId, { groupId, title: 'AquaLoop team', ownerDid: dids.ada }, 'confirmed', 'tx-seed-group'),
  record('group-create', dids.priya, groupId2, { groupId: groupId2, title: 'GreenWave team', ownerDid: dids.priya }, 'confirmed', 'tx-seed-group2'),
  record('group-create', dids.priya, groupId3, { groupId: groupId3, title: 'QuantumAI team', ownerDid: dids.priya }, 'confirmed', 'tx-seed-group3'),
  record('group-create', dids.neelesh, groupId4, { groupId: groupId4, title: 'SolarStream team', ownerDid: dids.neelesh }, 'confirmed', 'tx-seed-group4'),
  record('group-create', dids.ben, groupId5, { groupId: groupId5, title: 'BioMesh team', ownerDid: dids.ben }, 'confirmed', 'tx-seed-group5'),

  // ── Projects ──────────────────────────────────────────────────────────────
  record('project', dids.ada, projectId, { groupId, ipId, title: 'AquaLoop prototype build', stage: 'prototype', visibility: 'private', summaryCid: 'cid:aqualoop-summary', validated: false }, 'confirmed', 'tx-seed-project'),
  record('project', dids.priya, projectId2, { groupId: groupId2, ipId: ipId2, title: 'GreenWave tidal energy system', stage: 'idea', visibility: 'public', summaryCid: 'cid:greenwave-summary', validated: false }, 'confirmed', 'tx-seed-project2'),
  record('project', dids.priya, projectId3, { groupId: groupId3, ipId: ipId3, title: 'QuantumAI inference chip', stage: 'prototype', visibility: 'public', summaryCid: 'cid:quantumai-summary', validated: true }, 'confirmed', 'tx-seed-project3'),
  record('project', dids.neelesh, projectId4, { groupId: groupId4, title: 'SolarStream rooftop grid', stage: 'prototype', visibility: 'public', summaryCid: 'cid:solarstream-summary', validated: false }, 'confirmed', 'tx-seed-project4'),
  record('project', dids.ben, projectId5, { groupId: groupId5, title: 'BioMesh neural interface', stage: 'idea', visibility: 'public', summaryCid: 'cid:biomesh-summary', validated: false }, 'confirmed', 'tx-seed-project5'),

  // ── Group invites ─────────────────────────────────────────────────────────
  record('group-invite', dids.ada, groupId, { groupId, inviteeDid: dids.ben, role: 'Contributor', status: 'accepted' }, 'confirmed', 'tx-seed-invite'),
  record('group-invite', dids.priya, groupId3, { groupId: groupId3, inviteeDid: dids.kai, role: 'Contributor', status: 'accepted' }, 'confirmed', 'tx-seed-invite3'),

  // ── Worklog & Payout (existing) ───────────────────────────────────────────
  record('worklog', dids.ben, projectId, { projectId, hours: 6.5, desc: 'desiccant wheel CAD v2', periodStart: '2026-10-01', periodEnd: '2026-10-08', status: 'settled', memberDid: dids.ben }, 'confirmed', 'tx-seed-worklog'),
  record('payout', dids.ada, dids.ben, { projectId, toDid: dids.ben, amount: 390, token: 'BIG', worklogIds: ['tx-seed-worklog'], txRef: 'BIG-TX-390-VERIFIED', settlementVerified: true }, 'confirmed', 'tx-seed-payout'),

  // ── Subscription ──────────────────────────────────────────────────────────
  record('subscription-plan', dids.nimbus, 'Business', { tier: 'Business', priceMonthly: 250, priceYearly: 2500, token: 'USD' }, 'confirmed', 'tx-seed-plan'),
  record('subscription', dids.nimbus, 'Business', { subscriber: dids.nimbus, tier: 'Business', billing: 'yearly', periodEnd: '2027-10-09T00:00:00.000Z', txRef: 'NIMBUS-SUB-VERIFIED', status: 'active' }, 'confirmed', 'tx-seed-subscription'),

  // ── CAMPAIGNS ─────────────────────────────────────────────────────────────

  // 1. AquaLoop – reward – OPEN (Ada)
  record('campaign', dids.ada, campaignId, {
    projectId, title: 'Build the AquaLoop prototype',
    model: 'reward', goal: 120000, currency: 'BIG',
    valueUsd: 60000, deadline: '2026-12-31T23:59:59.000Z',
    termsCid: 'cid:aqualoop-terms', status: 'open',
    story: 'AquaLoop harvests water from air using a revolutionary desiccant wheel. Back us to build the field prototype and prove it works at scale. Backers receive a unit of the first production run.',
    receiveAddress: chainAddresses[dids.ada],
  } as any, 'confirmed', 'tx-seed-campaign'),

  // 2. GreenWave – free support – OPEN (Priya) – small goal, 12 backers
  record('campaign', dids.priya, campaignId2, {
    projectId: projectId2, title: 'Support GreenWave open research',
    model: 'free', goal: 5000, currency: 'BIG',
    valueUsd: 2500, deadline: '2026-11-30T23:59:59.000Z',
    termsCid: 'cid:greenwave-terms', status: 'open',
    story: 'We are open-sourcing our tidal energy research. Every BIG you send helps us cover compute costs. No rewards, just open science.',
    receiveAddress: chainAddresses[dids.priya],
  } as any, 'confirmed', 'tx-seed-campaign2'),

  // 3. QuantumAI – public-equity – OPEN (Priya, KYC valid)
  record('campaign', dids.priya, campaignId3, {
    projectId: projectId3, title: 'QuantumAI Series A Round',
    model: 'public-equity', goal: 500000, currency: 'BIG',
    valueUsd: 250000, deadline: '2026-12-15T23:59:59.000Z',
    termsCid: 'cid:quantumai-terms', status: 'open',
    tokenId: 'QAIT-001',
    story: 'Join the equity round for QuantumAI. 1 unit per BIG pledged. We build distributed AI inference silicon for edge devices.',
    receiveAddress: chainAddresses[dids.priya],
  } as any, 'confirmed', 'tx-seed-campaign3'),

  // 4. SolarStream – reward – ending in 2 days, 95% funded
  record('campaign', dids.neelesh, campaignId4, {
    projectId: projectId4, title: 'SolarStream Grid Pilot',
    model: 'reward', goal: 20000, currency: 'BIG',
    valueUsd: 10000, deadline: twodays,
    termsCid: 'cid:solarstream-terms', status: 'open',
    story: 'Help us install the first SolarStream rooftop micro-grid in 50 homes.',
    receiveAddress: chainAddresses[dids.neelesh],
  } as any, 'confirmed', 'tx-seed-campaign4'),

  // 5. BioMesh – closed-reached
  record('campaign', dids.ben, campaignId5, {
    projectId: projectId5, title: 'BioMesh Neural Interface Beta',
    model: 'free', goal: 8000, currency: 'BIG',
    valueUsd: 4000, deadline: '2026-09-01T00:00:00.000Z',
    termsCid: 'cid:biomesh-terms', status: 'closed',
    story: 'Closed campaign that reached its goal.',
    receiveAddress: chainAddresses[dids.ben],
  } as any, 'confirmed', 'tx-seed-campaign5'),

  // 6. SolarStream second – closed-missed
  record('campaign', dids.neelesh, campaignId6, {
    projectId: projectId4, title: 'SolarStream Phase 0 – Closed',
    model: 'reward', goal: 50000, currency: 'BIG',
    valueUsd: 25000, deadline: '2026-08-01T00:00:00.000Z',
    termsCid: 'cid:solarstream-terms2', status: 'closed',
    story: 'Earlier campaign that did not reach goal.',
    receiveAddress: chainAddresses[dids.neelesh],
  } as any, 'confirmed', 'tx-seed-campaign6'),

  // ── MILESTONES ─────────────────────────────────────────────────────────────

  // AquaLoop milestones
  record('campaign-milestone', dids.ada, campaignId, { campaignId, index: 0, title: 'Prototype', amount: 10000, status: 'reached', evidenceCid: 'cid:prototype-evidence' }, 'confirmed', 'tx-seed-milestone-0'),
  record('campaign-milestone', dids.ada, campaignId, { campaignId, index: 1, title: 'Field test', amount: 20000, status: 'open' as any, evidenceCid: '' }, 'confirmed', 'tx-seed-milestone-1'),

  // ── PLEDGES ───────────────────────────────────────────────────────────────

  // AquaLoop – Talia 5000 BIG verified
  record('pledge', dids.talia, campaignId, { campaignId, amount: 5000, currency: 'BIG', txRef: 'TALIA-BIG-5000-VERIFIED', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-talia'),
  record('pledge', dids.talia, campaignId3, { campaignId: campaignId3, amount: 25000, currency: 'BIG', txRef: 'TALIA-BIG-QAI-VERIFIED', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-talia-qai'),

  // AquaLoop – pending 1000 BIG (Ben, anonymous)
  record('pledge', dids.ben, campaignId, { campaignId, amount: 1000, currency: 'BIG', txRef: 'PENDING-TX-UNCONFIRMED', anon: true, settlementVerified: false }, 'pending', 'tx-seed-pledge-pending'),

  // GreenWave – anonymous pledge verified (anon1)
  record('pledge', dids.anon1, campaignId2, { campaignId: campaignId2, amount: 500, currency: 'BIG', txRef: 'ANON1-VERIFIED-TX', anon: true, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-anon1'),

  // GreenWave – anonymous pledge verified (anon2)
  record('pledge', dids.anon2, campaignId2, { campaignId: campaignId2, amount: 300, currency: 'BIG', txRef: 'ANON2-VERIFIED-TX', anon: true, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-anon2'),

  // GreenWave – 12 backers (simulated with bulk)
  record('pledge', dids.talia, campaignId2, { campaignId: campaignId2, amount: 200, currency: 'BIG', txRef: 'GREENWAVE-TALIA-200', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-gw1'),
  record('pledge', dids.kai, campaignId2, { campaignId: campaignId2, amount: 100, currency: 'BIG', txRef: 'GREENWAVE-KAI-100', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-gw2'),

  // SolarStream 4-day campaign – 95% funded (19,000 / 20,000)
  record('pledge', dids.talia, campaignId4, { campaignId: campaignId4, amount: 15000, currency: 'BIG', txRef: 'SOLAR-TALIA-15000', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-solar1'),
  record('pledge', dids.kai, campaignId4, { campaignId: campaignId4, amount: 4000, currency: 'BIG', txRef: 'SOLAR-KAI-4000', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-solar2'),

  // BioMesh closed-reached pledges (>= goal)
  record('pledge', dids.talia, campaignId5, { campaignId: campaignId5, amount: 9000, currency: 'BIG', txRef: 'BIOMESH-TALIA-9000', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-bio1'),

  // SolarStream closed-missed pledges (< goal)
  record('pledge', dids.nimbus, campaignId6, { campaignId: campaignId6, amount: 10000, currency: 'BIG', txRef: 'SOLAR-NIMBUS-10000', anon: false, settlementVerified: true }, 'confirmed', 'tx-seed-pledge-solar-missed'),

  // Settlement failure reason fixtures (pledges for testing)
  record('pledge', dids.kai, campaignId2, { campaignId: campaignId2, amount: 500, currency: 'BIG', txRef: 'FAIL-NOT-FOUND', anon: false, settlementVerified: false }, 'confirmed', 'tx-seed-pledge-fail-notfound'),
  record('pledge', dids.kai, campaignId2, { campaignId: campaignId2, amount: 50, currency: 'BIG', txRef: 'FAIL-AMOUNT-LOW', anon: false, settlementVerified: false }, 'confirmed', 'tx-seed-pledge-fail-amount'),
  record('pledge', dids.nimbus, campaignId3, { campaignId: campaignId3, amount: 500, currency: 'BIG', txRef: 'FAIL-WRONG-MEMO', anon: false, settlementVerified: false }, 'confirmed', 'tx-seed-pledge-fail-memo'),

  // ── CAMPAIGN UPDATES (AquaLoop – 3 updates) ───────────────────────────────
  record('campaign-update', dids.ada, campaignId, { campaignId, updateId: 'upd-1', title: 'Prototype casing complete!', body: 'We finished the outer casing design. Files uploaded to our secure workspace. On track for field test next month.', ts: '2026-10-01T10:00:00.000Z' } as any, 'confirmed', 'tx-seed-update-1'),
  record('campaign-update', dids.ada, campaignId, { campaignId, updateId: 'upd-2', title: 'Desiccant wheel stress test passed', body: '98% efficiency under simulated desert conditions. Thank you all for believing in AquaLoop!', ts: '2026-10-05T14:30:00.000Z' } as any, 'confirmed', 'tx-seed-update-2'),
  record('campaign-update', dids.ada, campaignId, { campaignId, updateId: 'upd-3', title: 'Investor meeting confirmed', body: 'Met with two climate-tech funds. Planning to finalise terms next week. More soon.', ts: '2026-10-08T09:00:00.000Z' } as any, 'confirmed', 'tx-seed-update-3'),

  // ── IP license (existing – EU manufacturing, non-exclusive) ─────────────────
  record('ip-license', dids.ada, ipId, { ipId, licensee: dids.nimbus, termsCid: 'cid:nimbus-eu-terms', scope: 'EU manufacturing', royalty: 4.5, exclusive: false, status: 'active' }, 'confirmed', 'tx-seed-license'),

  // ── Second license on GreenWave – REVOKED ─────────────────────────────────
  record('ip-license', dids.priya, ipId2, { ipId: ipId2, licensee: dids.kai, termsCid: 'cid:greenwave-kai-terms', scope: 'Asia Pacific distribution', royalty: 3.0, exclusive: false, status: 'active' }, 'confirmed', 'tx-seed-license-gw-active'),
  record('ip-license', dids.priya, ipId2, { ipId: ipId2, licensee: dids.kai, termsCid: 'cid:greenwave-kai-terms', scope: 'Asia Pacific distribution', royalty: 3.0, exclusive: false, status: 'revoked' }, 'confirmed', 'tx-seed-license-gw-revoked'),

  // ── Pending IP transfer (Ada → Ben, Pending) ──────────────────────────────
  record('ip-transfer', dids.ada, ipId, { ipId, newOwner: dids.ben }, 'pending', 'tx-seed-transfer-pending'),

  // ── Rejected attack record ─────────────────────────────────────────────────
  record('ip-transfer', dids.attacker, ipId, { ipId, newOwner: dids.attacker, reason: 'Seeded invalid non-owner transfer' }, 'rejected', 'tx-seed-rejected-transfer', 'Only the current IP owner can transfer this asset.'),

  // ── KYC ATTESTATIONS ─────────────────────────────────────────────────────
  // Ada – accredited, valid (~1 year)
  record('kyc-attestation', SYSTEM_ISSUER_DID, dids.ada, { tier: 'accredited', issuer: 'IDIF Mock Attestor', expiresAt: '2027-10-09T00:00:00.000Z', attestationHash: 'sha256:kyc-ada-accredited' } as any, 'confirmed', 'tx-seed-kyc-ada'),
  // Talia – accredited, valid
  record('kyc-attestation', SYSTEM_ISSUER_DID, dids.talia, { tier: 'accredited', issuer: 'IDIF Mock Attestor', expiresAt: '2027-10-09T00:00:00.000Z', attestationHash: 'sha256:kyc-attestation-talia' } as any, 'confirmed', 'tx-seed-kyc-talia'),
  // Priya – accredited (campaign creation requires KYC)
  record('kyc-attestation', SYSTEM_ISSUER_DID, dids.priya, { tier: 'accredited', issuer: 'IDIF Mock Attestor', expiresAt: '2027-10-09T00:00:00.000Z', attestationHash: 'sha256:kyc-attestation-priya' } as any, 'confirmed', 'tx-seed-kyc-priya'),
  // Ben – EXPIRED
  record('kyc-attestation', SYSTEM_ISSUER_DID, dids.ben, { tier: 'basic', issuer: 'IDIF Mock Attestor', expiresAt: '2025-01-01T00:00:00.000Z', attestationHash: 'sha256:kyc-ben-expired' } as any, 'confirmed', 'tx-seed-kyc-ben-expired'),

  // ── SUBSCRIPTIONS ─────────────────────────────────────────────────────────
  // Ada – Business plan, active, 20 days left from seed date
  record('subscription', dids.ada, 'Business', { subscriber: dids.ada, tier: 'Business', billing: 'monthly', periodEnd: '2027-12-31T12:00:00.000Z', txRef: 'ADA-BUSINESS-SUB-VERIFIED', status: 'active' } as any, 'confirmed', 'tx-seed-sub-ada'),
  // Ben – Freelancer, EXPIRED
  record('subscription', dids.ben, 'Freelancer', { subscriber: dids.ben, tier: 'Freelancer', billing: 'monthly', periodEnd: '2026-09-01T00:00:00.000Z', txRef: 'BEN-FREELANCER-SUB-EXPIRED', status: 'active' } as any, 'confirmed', 'tx-seed-sub-ben'),

  // ── PAYMENT REQUESTS ──────────────────────────────────────────────────────
  // Open (Ada requesting from Neelesh, not overdue)
  record('payment-request', dids.ada, 'req-ada-neelesh-001', { requestId: 'req-ada-neelesh-001', to: dids.ada, amount: 2000, token: 'BIG', memo: 'Consulting fee – AquaLoop desiccant analysis', due: '2026-11-15T00:00:00.000Z', status: 'open' } as any, 'confirmed', 'tx-seed-payreq-1'),
  // Open and OVERDUE (Priya requesting from Nimbus)
  record('payment-request', dids.priya, 'req-priya-nimbus-001', { requestId: 'req-priya-nimbus-001', to: dids.priya, amount: 5000, token: 'BIG', memo: 'GreenWave license Q3 royalty', due: '2026-09-30T00:00:00.000Z', status: 'open' } as any, 'confirmed', 'tx-seed-payreq-2'),
  // Paid
  record('payment-request', dids.ada, 'req-ada-ben-001', { requestId: 'req-ada-ben-001', to: dids.ada, amount: 390, token: 'BIG', memo: 'Prototype CAD revision fee', due: '2026-10-20T00:00:00.000Z', status: 'paid', txRef: 'PAYREQ-ADA-BEN-PAID' } as any, 'confirmed', 'tx-seed-payreq-3'),
  // Cancelled
  record('payment-request', dids.priya, 'req-priya-kai-001', { requestId: 'req-priya-kai-001', to: dids.priya, amount: 800, token: 'BIG', memo: 'IP audit expense', due: '2026-10-25T00:00:00.000Z', status: 'cancelled' } as any, 'confirmed', 'tx-seed-payreq-4'),

  // ── POSTS (15 posts from 8 personas) ─────────────────────────────────────
  // Ada (2 posts: one plain, one linking AquaLoop IP)
  record('post-anchor', dids.ada, 'post-ada-001', { postId: 'post-ada-001', body: 'Excited to share that we just completed our first full-scale desiccant wheel test for AquaLoop. Results exceeded our 90% efficiency benchmark. Onwards to field testing in Q4!' } as any, 'confirmed', 'tx-post-ada-1'),
  record('post-anchor', dids.ada, 'post-ada-002', { postId: 'post-ada-002', body: 'Our atmospheric water harvesting patent is now sealed on the IDIF ledger. Proof of invention — timestamped, immutable, and verifiable.', linkedIpId: ipId } as any, 'confirmed', 'tx-post-ada-2'),

  // Ben (2 posts)
  record('post-anchor', dids.ben, 'post-ben-001', { postId: 'post-ben-001', body: 'Shipped CAD v4 for the AquaLoop casing. Reduced part count by 30%. Happy to collaborate on similar mechatronics problems — hit me up.' } as any, 'confirmed', 'tx-post-ben-1'),
  record('post-anchor', dids.ben, 'post-ben-002', { postId: 'post-ben-002', body: 'Session log sealed. 6.5 hours on structural FEM analysis. Every hour is recorded on-chain. Transparency first.' } as any, 'confirmed', 'tx-post-ben-2'),

  // Talia (2 posts: one very long)
  record('post-anchor', dids.talia, 'post-talia-001', { postId: 'post-talia-001', body: 'Just pledged to AquaLoop and QuantumAI. Both have strong fundamentals and verified IP. If you are building deep tech and need an angel check, DM me.' } as any, 'confirmed', 'tx-post-talia-1'),
  record('post-anchor', dids.talia, 'post-talia-002', { postId: 'post-talia-002', body: `A thread on why I believe decentralized IP registration changes everything for founders:

1. Traditional patent filings take 18–36 months and cost tens of thousands in legal fees. IDIF timestamps your idea in seconds.

2. Proof of prior art is now cryptographic, not a pile of dated notebooks.

3. Licensing becomes programmable. Royalty flows, exclusivity windows, jurisdiction splits — all on-chain.

4. Global reach on day one. No jurisdiction shopping. No embassy visits. One record, universally verifiable.

5. You keep ownership unless you transfer it. No surprise clauses from lawyers who bury things in appendices.

I have backed 14 deep-tech projects in 3 years. The ones that documented early and documented publicly outperformed in due diligence by a significant margin. Stop treating IP as an afterthought. Timestamp everything.` } as any, 'confirmed', 'tx-post-talia-2'),

  // Neelesh (2 posts)
  record('post-anchor', dids.neelesh, 'post-neelesh-001', { postId: 'post-neelesh-001', body: 'SolarStream Grid Pilot is 95% funded with 2 days left! Thank you to every backer. This is real money going into real hardware. Updates coming post-install.' } as any, 'confirmed', 'tx-post-neelesh-1'),
  record('post-anchor', dids.neelesh, 'post-neelesh-002', { postId: 'post-neelesh-002', body: 'Looking for a power electronics engineer for a 6-month contract. Must know SiC MOSFETs and grid synchronisation. BIG-denominated, escrowed. DM or apply through the project page.' } as any, 'confirmed', 'tx-post-neelesh-2'),

  // Priya (2 posts: one linking QuantumAI IP)
  record('post-anchor', dids.priya, 'post-priya-001', { postId: 'post-priya-001', body: 'QuantumAI Series A is live. We are building the distributed inference chip for the AI age. Join the round before the deadline — equity backed by a verified patent.', linkedIpId: ipId3 } as any, 'confirmed', 'tx-post-priya-1'),
  record('post-anchor', dids.priya, 'post-priya-002', { postId: 'post-priya-002', body: 'GreenWave tidal converter completed Phase 1 ocean trials. Energy density 40% above projections. We will publish the data as part of our open research commitment.' } as any, 'confirmed', 'tx-post-priya-2'),

  // Kai (2 posts)
  record('post-anchor', dids.kai, 'post-kai-001', { postId: 'post-kai-001', body: 'Backed both SolarStream and GreenWave this month. Portfolio getting greener by the week. Happy to advise founders on structuring equity rounds that actually close.' } as any, 'confirmed', 'tx-post-kai-1'),
  record('post-anchor', dids.kai, 'post-kai-002', { postId: 'post-kai-002', body: 'Hot take: most startup IP strategies are backwards. Register first, raise second. Your patent is your moat, not your pitch deck.' } as any, 'confirmed', 'tx-post-kai-2'),

  // NimbusWorks (1 post with image attachment)
  record('post-anchor', dids.nimbus, 'post-nimbus-001', { postId: 'post-nimbus-001', body: 'NimbusWorks GmbH just licensed the AquaLoop atmospheric water harvester for EU manufacturing. Proud to support clean-tech innovation through the IDIF platform.', attachmentCids: ['cid:nimbus-factory-photo'] } as any, 'confirmed', 'tx-post-nimbus-1'),
];

export const seedDids = dids;
export const seedIds = { ipId, ipId2, ipId3, groupId, projectId, campaignId, campaignId2, campaignId3, campaignId4, campaignId5, campaignId6 };
