/**
 * Integration tests for the IDIF projection/authorization layer.
 *
 * Skipped automatically when no Postgres is reachable. Each run uses a unique
 * throwaway schema, so it never touches the dev `idif` data.
 */
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import pg from 'pg';
import {
  didFromSeed,
  recordDigestHex,
  signDigestHex,
} from '../../services/backend/did.ts';
import { IdifStore } from './store.ts';
import { platformPriceBig } from './pricing.ts';
import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey.js';
import { Sha256Hash } from 'bigt-ai-ts/dist/net/bigt-ai/core/Sha256Hash.js';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/core/Utils.js';
import {
  equityIssueMessage,
  equityLegalDocHash,
  equityTokenId,
  signEquityOwnerProof,
} from './equity.ts';
import { buildServer } from './server.ts';
import { hashDid, type ChainEvent, type SocialRecord } from './records.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const POSTGRES_URL =
  process.env.POSTGRES_URL ?? 'postgres://dai:dai@localhost:7432/dai';
const schema = `idif_test_${randomBytes(4).toString('hex')}`;

let pool: pg.Pool | null = null;
let store: IdifStore | null = null;

try {
  const candidate = new pg.Pool({
    connectionString: POSTGRES_URL,
    options: `-c search_path=${schema},public`,
    max: 2,
  });
  await candidate.query('SELECT 1');
  const migration = (await readFile(path.join(here, '../migrations/001-idif.sql'), 'utf8'))
    // Keep table names (`idif_records`, ...) and only move the schema.
    .replace('CREATE SCHEMA IF NOT EXISTS idif', `CREATE SCHEMA IF NOT EXISTS ${schema}`)
    .replace('SET search_path TO idif, public', `SET search_path TO ${schema}, public`);
  await candidate.query(`CREATE SCHEMA ${schema}`);
  await candidate.query(migration);
  pool = candidate;
  store = new IdifStore(candidate, { autoConfirm: true });
} catch (error) {
  // Locally, no Postgres means "skip these integration tests". In CI a
  // configured database that cannot migrate must fail the job, not go green.
  if (process.env.CI) throw error;
  await pool?.end().catch(() => undefined);
  pool = null;
  store = null;
}

const maybe = store ? test : test.skip;

function identity() {
  const seed = randomBytes(32);
  return { seed, did: didFromSeed(seed) };
}

async function grantKyc(
  user: { seed: Uint8Array; did: string },
  tier: 'basic' | 'accredited' = 'basic',
) {
  const reference = randomBytes(16).toString('hex');
  await store!.startKycSession({
    did: user.did,
    tier,
    provider: 'stub',
    reference,
  });
  const expiresAt = Date.now() + 86_400_000;
  await store!.completeKycSession({
    did: user.did,
    reference,
    tier,
    decision: 'active',
    expiresAt,
  });
  const draft = await store!.kycAttestationDraft(user.did);
  assert.ok(draft);
  const applied = await store!.apply(
    event(user.seed, {
      type: 'social.kyc-attestation',
      from: user.did,
      to: user.did,
      tier,
      issuer: 'did:web:kyc.idif.local',
      expiresAt,
      attestationHash: draft!.attestationHash,
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);
}

function event(seed: Uint8Array, record: SocialRecord): ChainEvent {
  const signed = {
    ...record,
    sig: signDigestHex(seed, recordDigestHex(record)),
    sigScheme: 'ed25519',
  };
  return {
    txid: randomBytes(32).toString('hex'),
    memoKey: 'social.v1',
    memoValue: JSON.stringify(signed),
    final: true,
  };
}

async function createProject(owner: { seed: Uint8Array; did: string }) {
  const groupId = randomBytes(32).toString('hex');
  const created = await store!.apply(
    event(owner.seed, {
      type: 'social.group-create',
      from: owner.did,
      to: groupId,
      policy: 'invite',
      displayName: 'Test project',
      ts: Date.now(),
    }),
  );
  assert.equal(created.applied, true);
  const projected = await store!.apply(
    event(owner.seed, {
      type: 'social.project',
      from: owner.did,
      to: groupId,
      groupId,
      title: 'Test project',
      status: 'active',
      stage: 'idea',
      ts: Date.now(),
    }),
  );
  assert.equal(projected.applied, true);
  return groupId;
}

maybe('group invitations project membership only after the invitee accepts', async () => {
  const owner = identity();
  const invitee = identity();
  const other = identity();
  const groupId = await createProject(owner);

  const pending = await store!.apply(
    event(owner.seed, {
      type: 'social.group-invite',
      from: owner.did,
      to: invitee.did,
      groupId,
      inviteeDid: invitee.did,
      role: 'contributor',
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(pending.applied, true);
  assert.equal((await store!.invitesFor(invitee.did)).length, 1);

  const spoofed = await store!.apply(
    event(other.seed, {
      type: 'social.group-invite',
      from: other.did,
      to: invitee.did,
      groupId,
      inviteeDid: invitee.did,
      role: 'owner',
      status: 'accepted',
      ts: Date.now(),
    }),
  );
  assert.equal(spoofed.applied, false);
  assert.match(spoofed.reason ?? '', /invitee/);

  const accepted = await store!.apply(
    event(invitee.seed, {
      type: 'social.group-invite',
      from: invitee.did,
      to: invitee.did,
      groupId,
      inviteeDid: invitee.did,
      // A malicious acceptance must not be able to escalate the invited role.
      role: 'owner',
      status: 'accepted',
      ts: Date.now(),
    }),
  );
  assert.equal(accepted.applied, true);
  const detail = await store!.projectDetail(groupId, invitee.did);
  assert.equal(detail?.project.roles[invitee.did], 'contributor');
  assert.equal((await store!.invitesFor(invitee.did)).length, 0);
});

maybe('enforces IP ownership for registration, licensing and transfer', async () => {
  const owner = identity();
  const other = identity();
  const ipId = randomBytes(16).toString('hex');
  const registered = await store!.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Owned claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  assert.equal(registered.applied, true);

  const reclaim = await store!.apply(
    event(other.seed, {
      type: 'social.ip-register',
      from: other.did,
      to: ipId,
      title: 'Hijacked claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  assert.equal(reclaim.applied, false);
  assert.match(reclaim.reason ?? '', /already owned/);

  const license = await store!.apply(
    event(other.seed, {
      type: 'social.ip-license',
      from: other.did,
      to: ipId,
      licensee: owner.did,
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(license.applied, false);
  assert.match(license.reason ?? '', /current IP owner/);

  const transfer = await store!.apply(
    event(other.seed, {
      type: 'social.ip-transfer',
      from: other.did,
      to: ipId,
      newOwner: other.did,
      ts: Date.now(),
    }),
  );
  assert.equal(transfer.applied, false);
  assert.match(transfer.reason ?? '', /current IP owner/);

  const missing = await store!.apply(
    event(owner.seed, {
      type: 'social.ip-transfer',
      from: owner.did,
      to: randomBytes(16).toString('hex'),
      newOwner: other.did,
      ts: Date.now(),
    }),
  );
  assert.equal(missing.applied, false);
  assert.match(missing.reason ?? '', /unknown IP/);
});

maybe('reports pending until a trusted confirmation', async () => {
  const pending = new IdifStore(pool!, { autoConfirm: false });
  const owner = identity();
  const ipId = randomBytes(16).toString('hex');
  const applied = await pending.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Pending claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);
  assert.equal(applied.status, 'pending');
  assert.equal(await pending.ipDetail(ipId), null);

  // No auto-confirm: the server-side confirmation service re-validates the
  // stored author signature before projecting the record.
  const confirmedCount = await pending.confirmValidatedPending(200);
  assert.ok(confirmedCount >= 1);
  const confirmed = await pending.ipDetail(ipId);
  assert.equal(confirmed?.asset.status, 'registered');
});

maybe('enforces project visibility and masks anonymous pledge backers', async () => {
  const owner = identity();
  const viewer = identity();
  const groupId = randomBytes(32).toString('hex');
  await store!.apply(
    event(owner.seed, {
      type: 'social.project',
      from: owner.did,
      to: groupId,
      groupId,
      title: 'Private project',
      visibility: 'private',
      status: 'active',
      ts: Date.now(),
    }),
  );

  const ownerProjects = await store!.projectList({
    viewerDid: owner.did,
    limit: 50,
  });
  assert.ok(ownerProjects.some((project) => project.projectId === groupId));
  const viewerProjects = await store!.projectList({
    viewerDid: viewer.did,
    limit: 50,
  });
  assert.equal(viewerProjects.some((project) => project.projectId === groupId), false);
  assert.equal(await store!.projectDetail(groupId, viewer.did), null);

  const campaignId = randomBytes(16).toString('hex');
  await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Anonymous campaign',
      campaignModel: 'reward',
      goal: 1000,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  await store!.apply(
    event(viewer.seed, {
      type: 'social.pledge',
      from: viewer.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      anon: true,
      status: 'pending',
      ts: Date.now(),
    }),
  );

  const publicDetail = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(publicDetail?.pledges[0]?.backer, viewer.did);
  const maskedDetail = await store!.campaignDetail(
    campaignId,
    identity().did,
  );
  assert.equal(maskedDetail?.pledges[0]?.backer, null);
});

maybe('rejects duplicate txids', async () => {
  const owner = identity();
  const groupId = await createProject(owner);
  const ev = event(owner.seed, {
    type: 'social.project',
    from: owner.did,
    to: groupId,
    groupId,
    title: 'Updated project',
    status: 'active',
    ts: Date.now(),
  });
  const first = await store!.apply(ev);
  const second = await store!.apply(ev);
  assert.equal(first.applied, true);
  assert.equal(second.applied, false);
  assert.match(second.reason ?? '', /duplicate/);
});

maybe('rejects a project update from a non-owner', async () => {
  const owner = identity();
  const other = identity();
  const groupId = await createProject(owner);
  const result = await store!.apply(
    event(other.seed, {
      type: 'social.project',
      from: other.did,
      to: groupId,
      groupId,
      title: 'Hijacked',
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(result.applied, false);
  assert.match(result.reason ?? '', /owned by another/);
});

maybe('only project members may log work; owner may', async () => {
  const owner = identity();
  const member = identity();
  const outsider = identity();
  const groupId = await createProject(owner);

  const rejected = await store!.apply(
    event(outsider.seed, {
      type: 'social.worklog',
      from: outsider.did,
      to: groupId,
      hours: 2,
      description: 'not a member',
      status: 'submitted',
      ts: Date.now(),
    }),
  );
  assert.equal(rejected.applied, false);
  assert.match(rejected.reason ?? '', /members/);

  const accepted = await store!.apply(
    event(owner.seed, {
      type: 'social.worklog',
      from: owner.did,
      to: groupId,
      hours: 2,
      description: 'owner work',
      status: 'submitted',
      ts: Date.now(),
    }),
  );
  assert.equal(accepted.applied, true);

  const applied = await store!.apply(
    event(member.seed, {
      type: 'social.project-application',
      from: member.did,
      to: groupId,
      toDid: member.did,
      applyRole: 'contributor',
      description: 'please add me',
      status: 'applied',
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);

  const acceptedApp = await store!.apply(
    event(owner.seed, {
      type: 'social.project-application',
      from: owner.did,
      to: groupId,
      toDid: member.did,
      status: 'accepted',
      ts: Date.now(),
    }),
  );
  assert.equal(acceptedApp.applied, true);

  const memberWork = await store!.apply(
    event(member.seed, {
      type: 'social.worklog',
      from: member.did,
      to: groupId,
      hours: 1,
      description: 'accepted member work',
      status: 'submitted',
      ts: Date.now(),
    }),
  );
  assert.equal(memberWork.applied, true);
});

maybe('payouts stay recorded until a trusted settlement matches', async () => {
  const owner = identity();
  const payee = identity();
  const groupId = await createProject(owner);
  const base = {
    type: 'social.payout',
    from: owner.did,
    to: groupId,
    toDid: payee.did,
    amount: 25,
    currency: 'BIG',
    status: 'recorded',
    ts: Date.now(),
  } as const;
  const settledClaim = await store!.apply(event(owner.seed, { ...base, status: 'settled' }));
  assert.equal(settledClaim.applied, false);
  assert.match(settledClaim.reason ?? '', /derived/);
  const recorded = await store!.apply(event(owner.seed, base));
  assert.equal(recorded.applied, true);
  const txid = recorded.txid!;
  assert.equal((await store!.payoutById(txid))?.status, 'recorded');
  assert.equal(await store!.settlePayout({ txid, amount: 24, currency: 'BIG', payeeDid: payee.did }), false);
  assert.equal((await store!.payoutById(txid))?.status, 'recorded');
  assert.equal(await store!.settlePayout({ txid, amount: 25, currency: 'BIG', payeeDid: payee.did }), true);
  assert.equal((await store!.payoutById(txid))?.status, 'settled');
});

maybe('only the owner may record a payout', async () => {
  const owner = identity();
  const other = identity();
  const groupId = await createProject(owner);
  const rejected = await store!.apply(
    event(other.seed, {
      type: 'social.payout',
      from: other.did,
      to: groupId,
      toDid: owner.did,
      amount: 10,
      currency: 'BIG',
      status: 'recorded',
      ts: Date.now(),
    }),
  );
  assert.equal(rejected.applied, false);
  assert.match(rejected.reason ?? '', /owner/);
});

maybe('only the campaign owner may post updates or milestones', async () => {
  const owner = identity();
  const other = identity();
  const campaignId = randomBytes(16).toString('hex');
  const created = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Campaign',
      campaignModel: 'reward',
      goal: 1000,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(created.applied, true);

  for (const record of [
    {
      type: 'social.campaign-update',
      from: other.did,
      to: campaignId,
      body: 'hijack',
      ts: Date.now(),
    },
    {
      type: 'social.campaign-milestone',
      from: other.did,
      to: campaignId,
      index: 0,
      title: 'hijack',
      amount: 10,
      ts: Date.now(),
    },
  ]) {
    const result = await store!.apply(event(other.seed, record));
    assert.equal(result.applied, false);
    assert.match(result.reason ?? '', /campaign owner/);
  }

  const pledge = await store!.apply(
    event(other.seed, {
      type: 'social.pledge',
      from: other.did,
      to: campaignId,
      amount: 50,
      currency: 'BIG',
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(pledge.applied, true);
});

maybe('KYC sessions support rejection, approval and expiry', async () => {
  const user = identity();
  const tier = 'accredited';
  const reference = randomBytes(16).toString('hex');
  await store!.startKycSession({ did: user.did, tier, provider: 'stub', reference });

  const pending = await store!.kycStatus(user.did);
  assert.equal(pending.status, 'pending');
  assert.equal(await store!.kycAttestationDraft(user.did), null);

  await store!.completeKycSession({
    did: user.did,
    reference,
    tier,
    decision: 'rejected',
    expiresAt: null,
  });
  assert.equal((await store!.kycStatus(user.did)).status, 'rejected');
  assert.equal(await store!.kycAttestationDraft(user.did), null);

  const rejectedAttestation = await store!.apply(
    event(user.seed, {
      type: 'social.kyc-attestation',
      from: user.did,
      to: user.did,
      tier,
      issuer: 'did:web:kyc.idif.local',
      expiresAt: Date.now() + 86_400_000,
      attestationHash: randomBytes(32).toString('hex'),
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(rejectedAttestation.applied, false);
  assert.match(rejectedAttestation.reason ?? '', /KYC not approved/);

  const expiresAt = Date.now() + 86_400_000;
  await store!.completeKycSession({
    did: user.did,
    reference,
    tier,
    decision: 'active',
    expiresAt,
  });
  assert.equal((await store!.kycStatus(user.did)).status, 'active');
  const draft = await store!.kycAttestationDraft(user.did);
  assert.ok(draft);
  assert.equal(draft?.tier, tier);
  assert.match(draft?.attestationHash ?? '', /^[0-9a-f]{64}$/);

  const mismatchedHash = await store!.apply(
    event(user.seed, {
      type: 'social.kyc-attestation',
      from: user.did,
      to: user.did,
      tier,
      issuer: 'did:web:kyc.idif.local',
      expiresAt,
      attestationHash: randomBytes(32).toString('hex'),
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(mismatchedHash.applied, false);
  assert.match(mismatchedHash.reason ?? '', /hash mismatch/);

  const acceptedAttestation = await store!.apply(
    event(user.seed, {
      type: 'social.kyc-attestation',
      from: user.did,
      to: user.did,
      tier,
      issuer: 'did:web:kyc.idif.local',
      expiresAt,
      attestationHash: draft!.attestationHash,
      status: 'active',
      ts: Date.now(),
    }),
  );
  assert.equal(acceptedAttestation.applied, true);

  await pool!.query(
    `UPDATE kyc_sessions SET expires_at=$2 WHERE did_hash=$1`,
    [hashDid(user.did), Date.now() - 1000],
  );
  assert.equal(await store!.kycAttestationDraft(user.did), null);
});

maybe('subscriptions require a verified payment receipt', async () => {
  const user = identity();
  const planId = 'Freelancer';
  const txRef = randomBytes(16).toString('hex');
  const subscription = {
    type: 'social.subscription' as const,
    from: user.did,
    to: planId,
    subscriber: user.did,
    periodEnd: new Date(Date.now() + 86_400_000).toISOString(),
    txRef,
    status: 'active' as const,
    ts: Date.now(),
  };

  const unverified = await store!.apply(event(user.seed, subscription));
  assert.equal(unverified.applied, false);
  assert.match(unverified.reason ?? '', /payment not verified/);

  await assert.rejects(store!.verifyPayment({ txRef, did: user.did, planId, amount: 19 }), /price/);
  const before = Date.now();
  await store!.verifyPayment({ txRef, did: user.did, planId, amount: 38 });
  const verified = await store!.apply(
    event(user.seed, { ...subscription, ts: Date.now() + 1 }),
  );
  assert.equal(verified.applied, true);

  const replay = await store!.apply(
    event(user.seed, { ...subscription, ts: Date.now() + 2 }),
  );
  assert.equal(replay.applied, false);
  assert.match(replay.reason ?? '', /already consumed/);

  const [monthly] = await store!.subscriptions(user.did);
  const monthEnd = Date.parse(monthly.periodEnd);
  assert.ok(monthEnd >= before + 30 * 86400000 && monthEnd <= Date.now() + 30 * 86400000);
  const annualRef = randomBytes(16).toString('hex');
  await assert.rejects(store!.verifyPayment({ txRef: annualRef, did: user.did, planId, period: 'yearly', amount: 38 }), /price/);
  await store!.verifyPayment({ txRef: annualRef, did: user.did, planId, period: 'yearly', amount: 410 });
  assert.equal((await store!.apply(event(user.seed, { ...subscription, txRef: annualRef }))).applied, true);
  const [renewed] = await store!.subscriptions(user.did);
  assert.equal(renewed.billingPeriod, 'yearly');
  assert.equal(Date.parse(renewed.periodEnd), monthEnd + 365 * 86400000);
});

maybe('invoice and plan updates require their original issuer', async () => {
  const owner = identity();
  const other = identity();
  const id = randomBytes(16).toString('hex');
  const invoice = { type: 'social.payment-request', from: owner.did, to: id, toDid: other.did, amount: 10, status: 'open', ts: Date.now() };
  const plan = { type: 'social.subscription-plan', from: owner.did, to: id, priceMonthly: 15, tier: 'Creator', ts: Date.now() };
  for (const record of [invoice, plan]) assert.equal((await store!.apply(event(owner.seed, record))).applied, true);
  const invoices = await store!.paymentRequests(owner.did, 1);
  const plans = await store!.subscriptionPlans(200);
  assert.equal((await store!.apply(event(other.seed, { ...invoice, from: other.did, toDid: owner.did, amount: 9, status: 'cancelled' }))).applied, false);
  assert.equal((await store!.apply(event(other.seed, { ...plan, from: other.did, priceMonthly: 1, tier: 'Business' }))).applied, false);
  assert.deepEqual(await store!.paymentRequests(owner.did, 1), invoices);
  assert.deepEqual(await store!.subscriptionPlans(200), plans);
});

maybe('HTTP private reads and KYC require a current login for the subject', async (t) => {
  const owner = identity();
  const applicant = identity();
  const stranger = identity();
  const secret = randomBytes(32).toString('hex');
  const previous = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = secret;
  t.after(() => { if (previous === undefined) delete process.env.AUTH_SECRET; else process.env.AUTH_SECRET = previous; });
  const headers = (payload: object) => {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
    return { authorization: `Bearer ${encoded}.${signature}` };
  };
  const iat = Math.floor(Date.now() / 1000);
  const oldProvider = process.env.KYC_DEV_COMPLETE;
  delete process.env.KYC_DEV_COMPLETE;
  const app = buildServer(store!);
  if (oldProvider !== undefined) process.env.KYC_DEV_COMPLETE = oldProvider;
  t.after(() => app.close());
  const id = await createProject(owner);
  const url = `/projects/${id}`;
  for (const claims of [{ did: owner.did, nonce: 'fixture', expiresAt: Date.now() + 60000 },
    { did: owner.did, iat: iat - 7 * 86400 }, { did: stranger.did, iat }]) {
    assert.equal((await app.inject({ url, headers: headers(claims) })).statusCode, 404);
  }
  assert.equal((await app.inject({ url, headers: headers({ did: owner.did, iat }) })).statusCode, 200);
  await store!.apply(event(owner.seed, { type: 'social.project', from: owner.did, to: id, title: 'Visible', visibility: 'public', ts: Date.now() }));
  for (const user of [applicant, stranger]) {
    const result = await store!.apply(event(user.seed, { type: 'social.project-application', from: user.did, to: id, toDid: user.did, status: 'applied', ts: Date.now() }));
    assert.equal(result.applied, true);
  }
  assert.deepEqual((await app.inject({ url })).json().applications, []);
  const ownView = await app.inject({ url, headers: headers({ did: applicant.did, iat }) });
  assert.deepEqual(ownView.json().applications.map((row: { applicant: string }) => row.applicant), [applicant.did]);
  assert.equal((await app.inject({ url, headers: headers({ did: owner.did, iat }) })).json().applications.length, 2);
  const session = { method: 'POST' as const, url: '/kyc/session', payload: { did: owner.did } };
  assert.equal((await app.inject(session)).statusCode, 401);
  assert.equal((await app.inject({ ...session, headers: headers({ did: stranger.did, iat }) })).statusCode, 403);
  assert.equal((await app.inject({ ...session, headers: headers({ did: owner.did, iat }) })).statusCode, 503);
  assert.equal((await store!.kycStatus(owner.did)).status, 'none');
});

maybe('certificate HTTP route requires a matching receipt even with legacy projection data', async (t) => {
  const pending = new IdifStore(pool!);
  const owner = identity();
  const ip = randomBytes(16).toString('hex');
  const ts = Date.now() - 86400000;
  const ev = event(owner.seed, { type: 'social.ip-register', from: owner.did, to: ip, title: 'Legacy', ipKind: 'copyright', ts });
  assert.equal((await pending.apply(ev)).status, 'pending');
  await pool!.query(`INSERT INTO ip_assets(ip_id,owner_hash,owner_did,ip_kind,title,txid,ts) VALUES ($1,$2,$3,'copyright','Legacy',$4,$5)`, [ip, hashDid(owner.did), owner.did, ev.txid, new Date(ts)]);
  const app = buildServer(pending);
  t.after(() => app.close());
  const url = `/ip/${ip}/certificate?format=json`;
  assert.equal((await app.inject({ url })).statusCode, 404);
  const start = Date.now();
  await pending.confirm(ev.txid);
  const cert = (await app.inject({ url })).json();
  assert.equal(Date.parse(cert.authoredAt), ts);
  assert.ok(Date.parse(cert.anchoredAt) >= start);
});

maybe('registers and upserts push tokens', async () => {
  const user = identity();
  await store!.registerPushToken({
    did: user.did,
    token: 'ExponentPushToken[test-token]',
    platform: 'android',
  });
  await store!.registerPushToken({
    did: user.did,
    token: 'ExponentPushToken[test-token]',
    platform: 'ios',
  });
  assert.equal(await store!.pushTokenCount(user.did), 1);

  await store!.registerPushToken({
    did: user.did,
    token: 'ExponentPushToken[second-token]',
    platform: 'android',
  });
  assert.equal(await store!.pushTokenCount(user.did), 2);
});

maybe('anchors accepted records once and confirms them on L1-SOCIAL', async () => {
  const anchored: string[] = [];
  const chained = new IdifStore(pool!, {
    autoConfirm: true,
    chain: {
      async submit(record) {
        anchored.push(record.type);
        return 'ab'.repeat(32);
      },
      async status() {
        return 'confirmed';
      },
    },
  });
  const owner = identity();
  const ev = event(owner.seed, {
    type: 'social.ip-register',
    from: owner.did,
    to: randomBytes(16).toString('hex'),
    title: 'Anchored claim',
    ipKind: 'copyright',
    ts: Date.now(),
  });
  const applied = await chained.apply(ev);
  assert.equal(applied.applied, true);
  assert.equal(applied.chainTxid, undefined);
  assert.equal(await chained.anchorPending(50, [ev.txid]), 1);
  assert.deepEqual(anchored, ['social.ip-register']);

  const row = await pool!.query(
    'SELECT chain_txid, chain_anchored_at, chain_confirmed_at, chain_error FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.equal(row.rows[0].chain_txid, 'ab'.repeat(32));
  assert.ok(row.rows[0].chain_anchored_at);
  assert.equal(row.rows[0].chain_confirmed_at, null);
  assert.equal(row.rows[0].chain_error, null);

  assert.equal(await chained.confirmPending(50, [ev.txid]), 1);
  const confirmed = await pool!.query(
    'SELECT chain_confirmed_at FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.ok(confirmed.rows[0].chain_confirmed_at);

  const duplicate = await chained.apply(ev);
  assert.equal(duplicate.applied, false);
  assert.match(duplicate.reason ?? '', /duplicate/);
  assert.equal(await chained.anchorPending(50, [ev.txid]), 0);
  assert.deepEqual(anchored, ['social.ip-register']);
});

maybe('publishes only public records and commits or skips private ones', async () => {
  const seen: SocialRecord[] = [];
  const chained = new IdifStore(pool!, {
    autoConfirm: true,
    chain: {
      async submit(record) {
        seen.push(record);
        return randomBytes(32).toString('hex');
      },
      async status() {
        return 'confirmed';
      },
    },
  });
  const owner = identity();
  const campaign = randomBytes(16).toString('hex');
  const campaignEv = event(owner.seed, {
    type: 'social.campaign',
    from: owner.did,
    to: campaign,
    title: 'Public campaign',
    campaignModel: 'reward',
    goal: 1000,
    currency: 'BIG',
    status: 'open',
    ts: Date.now(),
  });
  assert.equal((await chained.apply(campaignEv)).applied, true);

  const backer = identity();
  const pledgeEv = event(backer.seed, {
    type: 'social.pledge',
    from: backer.did,
    to: campaign,
    amount: 10,
    currency: 'BIG',
    anon: true,
    status: 'pending',
    ts: Date.now(),
  });
  assert.equal((await chained.apply(pledgeEv)).applied, true);

  const group = randomBytes(32).toString('hex');
  const groupEv = event(owner.seed, {
    type: 'social.group-create',
    from: owner.did,
    to: group,
    policy: 'invite',
    displayName: 'Private group',
    ts: Date.now(),
  });
  assert.equal((await chained.apply(groupEv)).applied, true);
  const projectEv = event(owner.seed, {
    type: 'social.project',
    from: owner.did,
    to: group,
    groupId: group,
    title: 'Secret project',
    status: 'active',
    stage: 'idea',
    visibility: 'private',
    ts: Date.now(),
  });
  assert.equal((await chained.apply(projectEv)).applied, true);

  const scoped = [campaignEv.txid, pledgeEv.txid, groupEv.txid, projectEv.txid];
  assert.equal(await chained.anchorPending(50, scoped), 3);

  const campaignAnchored = seen.find(
    (record) => record.type === 'social.campaign',
  );
  assert.equal(campaignAnchored?.title, 'Public campaign');
  const envelope = seen.find(
    (record) =>
      record.type === 'social.anchor' && record.recordType === 'social.project',
  );
  assert.ok(envelope);
  assert.equal(envelope?.title, undefined);
  assert.match(String(envelope?.commitment), /^[0-9a-f]{64}$/);
  assert.equal(
    seen.some((record) => record.type === 'social.pledge'),
    false,
  );
  const skipped = await pool!.query(
    'SELECT chain_skipped, chain_error FROM idif_records WHERE txid=$1',
    [pledgeEv.txid],
  );
  assert.equal(skipped.rows[0].chain_skipped, true);
  assert.match(skipped.rows[0].chain_error, /anonymous pledge/);
});

maybe('anchors accepted records then confirms them after chain finality', async () => {
  const seen: string[] = [];
  const chained = new IdifStore(pool!, {
    autoConfirm: false,
    requireChainConfirmation: true,
    chain: {
      async submit(record) {
        seen.push(record.type);
        return 'ef'.repeat(32);
      },
      async status() {
        return 'confirmed';
      },
    },
  });
  const owner = identity();
  const ipId = randomBytes(16).toString('hex');
  const ev = event(owner.seed, {
    type: 'social.ip-register',
    from: owner.did,
    to: ipId,
    title: 'Awaiting chain finality',
    ipKind: 'copyright',
    ts: Date.now(),
  });
  const applied = await chained.apply(ev);
  assert.equal(applied.applied, true);
  assert.equal(applied.status, 'pending');

  // Acceptance anchors the record, but it stays pending (and invisible) until
  // the relay transaction reaches CONFIRMED.
  assert.equal(await chained.anchorPending(50, [ev.txid]), 1);
  assert.deepEqual(seen, ['social.ip-register']);
  const pending = await pool!.query(
    'SELECT chain_status, chain_txid, chain_confirmed_at FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.equal(pending.rows[0].chain_status, 'pending');
  assert.equal(pending.rows[0].chain_txid, 'ef'.repeat(32));
  assert.equal(pending.rows[0].chain_confirmed_at, null);
  assert.equal(await chained.confirmValidatedPending(50), 0);
  assert.equal(await chained.ipDetail(ipId), null);

  assert.equal(await chained.confirmPending(50, [ev.txid]), 1);
  assert.ok((await chained.confirmValidatedPending(50)) >= 1);
  const confirmed = await pool!.query(
    'SELECT chain_status, chain_txid, chain_confirmed_at FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.equal(confirmed.rows[0].chain_status, 'confirmed');
  assert.equal(confirmed.rows[0].chain_txid, 'ef'.repeat(32));
  assert.ok(confirmed.rows[0].chain_confirmed_at);
  assert.equal((await chained.ipDetail(ipId))?.asset.status, 'registered');
});

maybe('keeps accepted records when the relay is offline and retries later', async () => {
  let fail = true;
  const chained = new IdifStore(pool!, {
    autoConfirm: true,
    chain: {
      async submit() {
        if (fail) throw new Error('L1 unreachable');
        return 'cd'.repeat(32);
      },
      async status() {
        return 'confirmed';
      },
    },
  });
  const owner = identity();
  const ev = event(owner.seed, {
    type: 'social.ip-register',
    from: owner.did,
    to: randomBytes(16).toString('hex'),
    title: 'Retry claim',
    ipKind: 'copyright',
    ts: Date.now(),
  });
  const applied = await chained.apply(ev);
  assert.equal(applied.applied, true);
  assert.equal(await chained.anchorPending(50, [ev.txid]), 0);

  const failed = await pool!.query(
    'SELECT chain_txid, chain_error, chain_attempts FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.equal(failed.rows[0].chain_txid, null);
  assert.match(failed.rows[0].chain_error, /L1 unreachable/);
  assert.equal(failed.rows[0].chain_attempts, 1);
  const status = await chained.chainStatus();
  assert.ok(status.pending >= 1);
  assert.ok(status.errors >= 1);

  fail = false;
  assert.equal(await chained.anchorPending(50, [ev.txid]), 1);
  assert.equal(await chained.confirmPending(50, [ev.txid]), 1);
  const recovered = await pool!.query(
    'SELECT chain_txid, chain_confirmed_at, chain_error FROM idif_records WHERE txid=$1',
    [ev.txid],
  );
  assert.equal(recovered.rows[0].chain_txid, 'cd'.repeat(32));
  assert.ok(recovered.rows[0].chain_confirmed_at);
  assert.equal(recovered.rows[0].chain_error, null);
});

maybe('rejects client-settled pledges and only a trusted receipt settles them', async () => {
  const owner = identity();
  const backer = identity();
  const campaignId = randomBytes(16).toString('hex');
  const campaign = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Settlement campaign',
      campaignModel: 'reward',
      goal: 1000,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(campaign.applied, true);

  const claimedSettled = await store!.apply(
    event(backer.seed, {
      type: 'social.pledge',
      from: backer.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      status: 'settled',
      ts: Date.now(),
    }),
  );
  assert.equal(claimedSettled.applied, false);
  assert.match(claimedSettled.reason ?? '', /derived by the verifier/);

  const txRef = randomBytes(16).toString('hex');
  const pending = await store!.apply(
    event(backer.seed, {
      type: 'social.pledge',
      from: backer.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      txRef,
      anon: false,
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(pending.applied, true);
  const beforeSettlement = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(beforeSettlement?.campaign.raised, 0);
  assert.equal(beforeSettlement?.campaign.pendingRaised, 10);

  const wrongPayee = await store!.settlePledge({
    campaignId,
    backerDid: backer.did,
    txRef,
    amount: 10,
    currency: 'BIG',
    payeeDid: backer.did,
  });
  assert.equal(wrongPayee.settled, false);
  assert.match(wrongPayee.reason ?? '', /campaign owner/);

  const wrongAmount = await store!.settlePledge({
    campaignId,
    backerDid: backer.did,
    txRef,
    amount: 11,
    currency: 'BIG',
    payeeDid: owner.did,
  });
  assert.equal(wrongAmount.settled, false);

  const settled = await store!.settlePledge({
    campaignId,
    backerDid: backer.did,
    txRef,
    amount: 10,
    currency: 'BIG',
    payeeDid: owner.did,
  });
  assert.deepEqual(settled, { settled: true });

  const row = await pool!.query(
    'SELECT status, settled_at FROM pledges WHERE campaign_id=$1 AND backer_hash=$2',
    [campaignId, hashDid(backer.did)],
  );
  assert.equal(row.rows[0].status, 'settled');
  assert.ok(row.rows[0].settled_at);
  const afterSettlement = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(afterSettlement?.campaign.raised, 10);
  assert.equal(afterSettlement?.campaign.pendingRaised, 0);
});

maybe('trusted verifier receipts enable billing without the dev flag', async (t) => {
  const secret = randomBytes(32).toString('hex');
  const token = randomBytes(16).toString('hex');
  const prevSecret = process.env.AUTH_SECRET;
  const prevToken = process.env.IDIF_CONFIRM_TOKEN;
  const prevDev = process.env.BILLING_DEV_VERIFY;
  process.env.AUTH_SECRET = secret;
  process.env.IDIF_CONFIRM_TOKEN = token;
  delete process.env.BILLING_DEV_VERIFY;
  t.after(() => {
    if (prevSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = prevSecret;
    if (prevToken === undefined) delete process.env.IDIF_CONFIRM_TOKEN;
    else process.env.IDIF_CONFIRM_TOKEN = prevToken;
    if (prevDev !== undefined) process.env.BILLING_DEV_VERIFY = prevDev;
  });
  const app = buildServer(store!);
  t.after(() => app.close());

  const user = identity();
  const txRef = randomBytes(16).toString('hex');
  const amount = platformPriceBig('Freelancer', 'yearly');
  assert.ok(amount);
  const encoded = Buffer.from(
    JSON.stringify({ did: user.did, iat: Math.floor(Date.now() / 1000) }),
  ).toString('base64url');
  const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
  const auth = { authorization: `Bearer ${encoded}.${signature}` };
  const payload = {
    txRef,
    did: user.did,
    planId: 'Freelancer',
    amount,
    period: 'yearly',
  };

  const missing = await app.inject({
    method: 'POST',
    url: '/billing/verify',
    headers: auth,
    payload,
  });
  assert.equal(missing.statusCode, 409);
  assert.equal(missing.json().code, 'receipt_required');

  const receipt = await app.inject({
    method: 'POST',
    url: '/billing/receipt',
    headers: { 'x-idif-confirm-token': token },
    payload,
  });
  assert.equal(receipt.statusCode, 200);

  const verified = await app.inject({
    method: 'POST',
    url: '/billing/verify',
    headers: auth,
    payload,
  });
  assert.equal(verified.statusCode, 200);
  assert.equal(verified.json().verified, true);
});

maybe('equity campaigns stay unfunded until the issuance is approved', async () => {
  const owner = identity();
  const backer = identity();
  const campaignId = randomBytes(16).toString('hex');
  const created = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Equity gate',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid: '11'.repeat(32),
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(created.applied, true);
  const tokenId = equityTokenId(campaignId, owner.did);
  const begun = await store!.beginEquityIssuance({
    campaignId,
    tokenId,
    ownerDid: owner.did,
    ownerPubkey: `05${'ef'.repeat(64)}`,
    model: 'public-equity',
    name: 'Equity gate',
    symbol: 'EQ-GATE',
    legalDocHash: equityLegalDocHash('11'.repeat(32)),
    totalUnits: 2000,
  });
  assert.ok(begun.issuance);

  const pledge = () =>
    event(backer.seed, {
      type: 'social.pledge',
      from: backer.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      txRef: randomBytes(16).toString('hex'),
      anon: false,
      status: 'pending',
      ts: Date.now(),
    });
  const blocked = await store!.apply(pledge());
  assert.equal(blocked.applied, false);
  assert.match(blocked.reason ?? '', /not approved/);

  await store!.updateEquityIssuance(campaignId, {
    status: 'approved',
    approved: true,
  });
  await grantKyc(backer);
  const detail = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(detail?.campaign.tokenApproved, true);
  const allowed = await store!.apply(pledge());
  assert.equal(allowed.applied, true);
});

maybe('equity distributions are recorded per pledge and cannot exceed the allocation', async () => {
  const owner = identity();
  const backer = identity();
  const campaignId = randomBytes(16).toString('hex');
  const summaryCid = '9a'.repeat(32);
  await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Distribution receipts',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid,
      status: 'open',
      ts: Date.now(),
    }),
  );
  const tokenId = equityTokenId(campaignId, owner.did);
  const begun = await store!.beginEquityIssuance({
    campaignId,
    tokenId,
    ownerDid: owner.did,
    ownerPubkey: `05${'ef'.repeat(64)}`,
    model: 'public-equity',
    name: 'Distribution receipts',
    symbol: 'EQ-DIST',
    legalDocHash: equityLegalDocHash(summaryCid),
    totalUnits: 2000,
  });
  assert.ok(begun.issuance);
  await store!.updateEquityIssuance(campaignId, {
    status: 'approved',
    approved: true,
  });
  await grantKyc(backer);
  const pledged = await store!.apply(
    event(backer.seed, {
      type: 'social.pledge',
      from: backer.did,
      to: campaignId,
      amount: 100,
      currency: 'BIG',
      units: 200,
      txRef: randomBytes(16).toString('hex'),
      anon: false,
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(pledged.applied, true);

  const recorded = await store!.recordEquityDistribution({
    tokenId,
    campaignId,
    backerDid: backer.did,
    units: 120,
    txid: randomBytes(32).toString('hex'),
  });
  assert.equal(recorded.ok, true);
  const detail = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(detail?.pledges[0]?.units, 200);
  assert.equal(detail?.pledges[0]?.distributedUnits, 120);

  const over = await store!.recordEquityDistribution({
    tokenId,
    campaignId,
    backerDid: backer.did,
    units: 90,
    txid: randomBytes(32).toString('hex'),
  });
  assert.equal(over.ok, false);
  assert.match(over.reason ?? '', /exceeds/);
});

maybe('equity issue route persists the request when the order chain is unreachable', async (t) => {
  const secret = randomBytes(32).toString('hex');
  const prev = {
    AUTH_SECRET: process.env.AUTH_SECRET,
    IDIF_EQUITY_MINTING: process.env.IDIF_EQUITY_MINTING,
    IDIF_EQUITY_ISSUER_KEY_HEX: process.env.IDIF_EQUITY_ISSUER_KEY_HEX,
    IDIF_ORDER_URL: process.env.IDIF_ORDER_URL,
    IDIF_ORDER_NETWORK: process.env.IDIF_ORDER_NETWORK,
    IDIF_ORDER_GENESIS_HASH: process.env.IDIF_ORDER_GENESIS_HASH,
  };
  process.env.AUTH_SECRET = secret;
  process.env.IDIF_EQUITY_MINTING = '1';
  process.env.IDIF_EQUITY_ISSUER_KEY_HEX = '03'.repeat(32);
  process.env.IDIF_ORDER_URL = 'http://127.0.0.1:1';
  process.env.IDIF_ORDER_NETWORK = 'test';
  process.env.IDIF_ORDER_GENESIS_HASH = 'ab'.repeat(32);
  t.after(() => {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const app = buildServer(store!);
  t.after(() => app.close());

  const owner = identity();
  const campaignId = randomBytes(16).toString('hex');
  await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Equity issue route',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid: '34'.repeat(32),
      status: 'open',
      ts: Date.now(),
    }),
  );
  const reference = randomBytes(16).toString('hex');
  await store!.startKycSession({
    did: owner.did,
    tier: 'basic',
    provider: 'external',
    reference,
  });
  await store!.completeKycSession({
    did: owner.did,
    reference,
    tier: 'basic',
    decision: 'active',
    expiresAt: Date.now() + 86_400_000,
  });
  const pq = PQKey.fromPrivateKeyHex('03'.repeat(32));
  const ownerPubkey = Utils.HEX.encode(pq.getPublicKeyBytes());
  const tokenId = equityTokenId(campaignId, owner.did);
  const totalUnits = 2000;
  const legalDocHash = equityLegalDocHash('34'.repeat(32));
  const message = equityIssueMessage({
    campaignId,
    tokenId,
    model: 'public-equity',
    ownerPubkey,
    totalUnits,
    legalDocHash,
  });
  const ownerSignature = signEquityOwnerProof(pq, message);
  const encoded = Buffer.from(
    JSON.stringify({ did: owner.did, iat: Math.floor(Date.now() / 1000) }),
  ).toString('base64url');
  const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
  const mismatched = await app.inject({
    method: 'POST',
    url: '/equity/issue',
    headers: { authorization: `Bearer ${encoded}.${signature}` },
    payload: {
      campaignId,
      tokenId,
      ownerPubkey,
      ownerSignature,
      legalDocHash: '12'.repeat(32),
      totalUnits,
    },
  });
  assert.equal(mismatched.statusCode, 400);
  assert.match(String(mismatched.json().error), /campaign terms/);

  const response = await app.inject({
    method: 'POST',
    url: '/equity/issue',
    headers: { authorization: `Bearer ${encoded}.${signature}` },
    payload: {
      campaignId,
      tokenId,
      ownerPubkey,
      ownerSignature,
      legalDocHash,
      totalUnits,
    },
  });
  assert.equal(response.statusCode, 502);
  const issuance = await store!.equityIssuance(campaignId);
  assert.equal(issuance?.status, 'failed');
  assert.equal(issuance?.tokenId, tokenId);
  const detail = await store!.campaignDetail(campaignId, owner.did);
  assert.equal(detail?.campaign.tokenId, tokenId);
  assert.equal(detail?.campaign.tokenApproved, false);
});

maybe('equity issuance pins the campaign terms after the issuance row exists', async () => {
  const owner = identity();
  const campaignId = randomBytes(16).toString('hex');
  const summaryCid = '56'.repeat(32);
  const created = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Pinned equity terms',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid,
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(created.applied, true);
  await store!.beginEquityIssuance({
    campaignId,
    tokenId: equityTokenId(campaignId, owner.did),
    ownerDid: owner.did,
    ownerPubkey: `05${'ef'.repeat(64)}`,
    model: 'public-equity',
    name: 'Pinned equity terms',
    symbol: 'EQ-PINNED',
    legalDocHash: equityLegalDocHash(summaryCid),
    totalUnits: 2000,
  });

  const changedGoal = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Pinned equity terms',
      campaignModel: 'public-equity',
      goal: 5000,
      currency: 'BIG',
      summaryCid,
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(changedGoal.applied, false);
  assert.match(changedGoal.reason ?? '', /immutable/);

  const changedTerms = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Pinned equity terms',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid: '90'.repeat(32),
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(changedTerms.applied, false);
  assert.match(changedTerms.reason ?? '', /immutable/);

  const changedCurrency = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Pinned equity terms',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'USD',
      summaryCid,
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(changedCurrency.applied, false);
  assert.match(changedCurrency.reason ?? '', /immutable/);

  const renamed = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Pinned equity terms (renamed)',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      summaryCid,
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(renamed.applied, true);
});

maybe('only one concurrent request may claim the order submission', async () => {
  const owner = identity();
  const campaignId = randomBytes(16).toString('hex');
  await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Claim once',
      campaignModel: 'public-equity',
      goal: 100,
      currency: 'BIG',
      summaryCid: 'ab'.repeat(32),
      status: 'open',
      ts: Date.now(),
    }),
  );
  await store!.beginEquityIssuance({
    campaignId,
    tokenId: equityTokenId(campaignId, owner.did),
    ownerDid: owner.did,
    ownerPubkey: `05${'ef'.repeat(64)}`,
    model: 'public-equity',
    name: 'Claim once',
    symbol: 'EQ-CLAIM',
    legalDocHash: equityLegalDocHash('ab'.repeat(32)),
    totalUnits: 200,
  });

  const firstClaim = randomBytes(16).toString('hex');
  const secondClaim = randomBytes(16).toString('hex');
  const claims = await Promise.all([
    store!.claimEquitySubmission(campaignId, firstClaim),
    store!.claimEquitySubmission(campaignId, secondClaim),
  ]);
  assert.equal(claims.filter((claim) => claim !== null).length, 1);
  const winner = claims[0] ? firstClaim : secondClaim;
  assert.equal(await store!.releaseEquitySubmission(campaignId, secondClaim), false);
  assert.equal(await store!.releaseEquitySubmission(campaignId, winner), true);
  assert.ok(await store!.claimEquitySubmission(campaignId, randomBytes(16).toString('hex')));
});

maybe('equity issuance requires active KYC and issuer configuration', async (t) => {

  const secret = randomBytes(32).toString('hex');
  const prevSecret = process.env.AUTH_SECRET;
  const prevMinting = process.env.IDIF_EQUITY_MINTING;
  process.env.AUTH_SECRET = secret;
  delete process.env.IDIF_EQUITY_MINTING;
  t.after(() => {
    if (prevSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = prevSecret;
    if (prevMinting === undefined) delete process.env.IDIF_EQUITY_MINTING;
    else process.env.IDIF_EQUITY_MINTING = prevMinting;
  });
  const app = buildServer(store!);
  t.after(() => app.close());

  const owner = identity();
  const campaignId = randomBytes(16).toString('hex');
  const campaign = await store!.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Equity campaign',
      campaignModel: 'public-equity',
      goal: 1000,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(campaign.applied, true);
  const reference = randomBytes(16).toString('hex');
  await store!.startKycSession({
    did: owner.did,
    tier: 'accredited',
    provider: 'external',
    reference,
  });
  await store!.completeKycSession({
    did: owner.did,
    reference,
    tier: 'accredited',
    decision: 'active',
    expiresAt: Date.now() + 86_400_000,
  });
  const headersFor = (did: string) => {
    const encoded = Buffer.from(
      JSON.stringify({ did, iat: Math.floor(Date.now() / 1000) }),
    ).toString('base64url');
    const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
    return { authorization: `Bearer ${encoded}.${signature}` };
  };
  const payload = {
    campaignId,
    tokenId: 'ab'.repeat(32),
    ownerPubkey: `05${'cd'.repeat(64)}`,
    ownerSignature: 'ef'.repeat(32),
    legalDocHash: '12'.repeat(32),
    totalUnits: 2000,
  };

  const noKyc = await app.inject({
    method: 'POST',
    url: '/equity/issue',
    headers: headersFor(identity().did),
    payload,
  });
  assert.equal(noKyc.statusCode, 403);

  const unconfigured = await app.inject({
    method: 'POST',
    url: '/equity/issue',
    headers: headersFor(owner.did),
    payload,
  });
  assert.equal(unconfigured.statusCode, 503);
});

maybe('the provider callback completes a KYC session', async (t) => {
  const token = randomBytes(16).toString('hex');
  const prevToken = process.env.IDIF_CONFIRM_TOKEN;
  process.env.IDIF_CONFIRM_TOKEN = token;
  t.after(() => {
    if (prevToken === undefined) delete process.env.IDIF_CONFIRM_TOKEN;
    else process.env.IDIF_CONFIRM_TOKEN = prevToken;
  });
  const app = buildServer(store!);
  t.after(() => app.close());

  const user = identity();
  const reference = randomBytes(16).toString('hex');
  await store!.startKycSession({
    did: user.did,
    tier: 'accredited',
    provider: 'external',
    reference,
  });
  for (const payload of [
    { did: user.did, reference, tier: 'accredited' },
    { did: user.did, reference, tier: 'accredited', decision: 'pending' },
    {
      did: user.did,
      reference,
      tier: 'accredited',
      decision: 'active',
      expiresAt: Date.now() - 1000,
    },
  ]) {
    const rejected = await app.inject({
      method: 'POST',
      url: '/kyc/callback',
      headers: { 'x-idif-confirm-token': token },
      payload,
    });
    assert.equal(rejected.statusCode, 400);
  }
  assert.equal((await store!.kycStatus(user.did)).status, 'pending');

  const callback = await app.inject({
    method: 'POST',
    url: '/kyc/callback',
    headers: { 'x-idif-confirm-token': token },
    payload: { did: user.did, reference, tier: 'accredited', decision: 'active' },
  });
  assert.equal(callback.statusCode, 200);
  const status = await store!.kycStatus(user.did);
  assert.equal(status.status, 'active');
  assert.equal(status.tier, 'accredited');
});

maybe('account deletion removes projections and records a server reference', async () => {
  const user = identity();
  const ipId = randomBytes(16).toString('hex');
  const groupId = randomBytes(32).toString('hex');
  await store!.apply(
    event(user.seed, {
      type: 'social.ip-register',
      from: user.did,
      to: ipId,
      title: 'Delete my claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  await store!.apply(
    event(user.seed, {
      type: 'social.project',
      from: user.did,
      to: groupId,
      groupId,
      title: 'Delete my project',
      visibility: 'public',
      status: 'active',
      ts: Date.now(),
    }),
  );
  await store!.registerPushToken({
    did: user.did,
    token: 'ExponentPushToken[delete-me]',
    platform: 'android',
  });
  const campaignId = randomBytes(16).toString('hex');
  await store!.apply(
    event(user.seed, {
      type: 'social.campaign',
      from: user.did,
      to: campaignId,
      groupId,
      title: 'Delete my campaign',
      campaignModel: 'free',
      goal: 100,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  await store!.apply(
    event(user.seed, {
      type: 'social.pledge',
      from: user.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      txRef: randomBytes(16).toString('hex'),
      status: 'pending',
      ts: Date.now(),
    }),
  );
  await store!.setUserState(user.did, 'follows', ['did:key:followed']);
  assert.equal((await store!.ipList({ ownerDid: user.did, limit: 200 })).length, 1);
  assert.equal(
    (await store!.projectList({ ownerDid: user.did, limit: 200 })).length,
    1,
  );
  assert.ok(await store!.campaignDetail(campaignId, user.did));

  const result = await store!.deleteAccount(user.did);
  assert.match(result.reference, /^DEL-/);
  assert.equal((await store!.ipList({ ownerDid: user.did, limit: 200 })).length, 0);
  assert.equal(
    (await store!.projectList({ ownerDid: user.did, limit: 200 })).length,
    0,
  );
  assert.equal(await store!.campaignDetail(campaignId, user.did), null);
  assert.equal(await store!.getUserState(user.did, 'follows'), null);
  assert.equal(await store!.pushTokenCount(user.did), 0);
  const raw = await pool!.query(
    `SELECT COUNT(*)::int AS count FROM idif_records
      WHERE from_did=$1 OR record::text LIKE $2`,
    [user.did, `%${user.did}%`],
  );
  assert.equal(raw.rows[0].count, 0);
  const row = await pool!.query(
    'SELECT reference, did_hash FROM account_deletions WHERE reference=$1',
    [result.reference],
  );
  assert.equal(row.rowCount, 1);
  assert.equal(row.rows[0].did_hash, hashDid(user.did));
  const columns = await pool!.query(
    `SELECT column_name FROM information_schema.columns
      WHERE table_schema=current_schema() AND table_name='account_deletions'`,
  );
  assert.equal(
    columns.rows.some((column) => column.column_name === 'did'),
    false,
  );
});

maybe('mine includes projects a DID belongs to and IPs they co-authored', async () => {
  const owner = identity();
  const member = identity();
  const groupId = await createProject(owner);
  const invited = await store!.apply(
    event(owner.seed, {
      type: 'social.group-invite',
      from: owner.did,
      to: member.did,
      groupId,
      inviteeDid: member.did,
      role: 'contributor',
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(invited.applied, true);
  const accepted = await store!.apply(
    event(member.seed, {
      type: 'social.group-invite',
      from: member.did,
      to: member.did,
      groupId,
      inviteeDid: member.did,
      role: 'contributor',
      status: 'accepted',
      ts: Date.now(),
    }),
  );
  assert.equal(accepted.applied, true);

  const memberProjects = await store!.projectList({
    ownerDid: member.did,
    limit: 200,
  });
  assert.ok(memberProjects.some((project) => project.projectId === groupId));

  const ipId = randomBytes(16).toString('hex');
  const registered = await store!.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Co-authored claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      authors: [owner.did, member.did],
      ts: Date.now(),
    }),
  );
  assert.equal(registered.applied, true);
  const memberIps = await store!.ipList({ ownerDid: member.did, limit: 200 });
  assert.ok(memberIps.some((asset) => asset.ipId === ipId));
});

maybe('confirmation marks invalid records rejected instead of starving newer ones', async () => {
  const pending = new IdifStore(pool!, { autoConfirm: false });
  const poisonedTxid = randomBytes(32).toString('hex');
  await pool!.query(
    `INSERT INTO idif_records
       (txid, type, from_did, to_ref, ts, record, chain_status)
     VALUES ($1,'social.ip-register',$2,$3,1,$4,'pending')`,
    [
      poisonedTxid,
      'did:key:z6Mkpoison',
      randomBytes(16).toString('hex'),
      JSON.stringify({
        type: 'social.ip-register',
        from: 'did:key:z6Mkpoison',
        to: 'poison',
        ts: 1,
        sig: 'not-a-valid-signature',
        sigScheme: 'ed25519',
      }),
    ],
  );

  const owner = identity();
  const ipId = randomBytes(16).toString('hex');
  const applied = await pending.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Newer valid claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);

  await pending.confirmValidatedPending(500);
  const poison = await pool!.query(
    'SELECT chain_status FROM idif_records WHERE txid=$1',
    [poisonedTxid],
  );
  assert.equal(poison.rows[0].chain_status, 'rejected');
  const valid = await pool!.query(
    'SELECT chain_status FROM idif_records WHERE txid=$1',
    [applied.txid],
  );
  assert.equal(valid.rows[0].chain_status, 'confirmed');
});

maybe('the settlement worker raises a campaign total without a manual call', async () => {
  const owner = identity();
  const backer = identity();
  const unverifiedBacker = identity();
  const campaignId = randomBytes(16).toString('hex');
  const verifiedTxRef = randomBytes(16).toString('hex');
  let verifierCalls = 0;
  const settlementStore = new IdifStore(pool!, {
    autoConfirm: true,
    payments: {
      verify: async (input) => {
        verifierCalls += 1;
        return input.txRef === verifiedTxRef;
      },
    },
  });
  const applied = await settlementStore.apply(
    event(owner.seed, {
      type: 'social.campaign',
      from: owner.did,
      to: campaignId,
      title: 'Auto-settled campaign',
      campaignModel: 'reward',
      goal: 1000,
      currency: 'BIG',
      status: 'open',
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);
  const unverified = await settlementStore.apply(
    event(unverifiedBacker.seed, {
      type: 'social.pledge',
      from: unverifiedBacker.did,
      to: campaignId,
      amount: 5,
      currency: 'BIG',
      txRef: randomBytes(16).toString('hex'),
      anon: false,
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(unverified.applied, true);
  const pledge = await settlementStore.apply(
    event(backer.seed, {
      type: 'social.pledge',
      from: backer.did,
      to: campaignId,
      amount: 10,
      currency: 'BIG',
      txRef: verifiedTxRef,
      anon: false,
      status: 'pending',
      ts: Date.now(),
    }),
  );
  assert.equal(pledge.applied, true);

  const settled = await settlementStore.settlePending(500);
  assert.equal(settled.pledges, 1);
  assert.ok(verifierCalls >= 2);
  const detail = await settlementStore.campaignDetail(campaignId, owner.did);
  assert.equal(detail?.campaign.raised, 10);
  assert.equal(detail?.campaign.pendingRaised, 5);
});

maybe('confirmation waits for chain finality when required', async () => {
  const pending = new IdifStore(pool!, {
    autoConfirm: false,
    requireChainConfirmation: true,
  });
  const owner = identity();
  const ipId = randomBytes(16).toString('hex');
  const applied = await pending.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Finality gated claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      ts: Date.now(),
    }),
  );
  assert.equal(applied.applied, true);
  assert.equal(applied.status, 'pending');

  // Signature is valid, but the relay transaction is not final yet.
  assert.equal(await pending.confirmValidatedPending(200), 0);
  assert.equal(await pending.ipDetail(ipId), null);

  await pool!.query(
    `UPDATE idif_records
        SET chain_txid=$2, chain_anchored_at=now(), chain_confirmed_at=now()
      WHERE txid=$1`,
    [applied.txid, randomBytes(32).toString('hex')],
  );
  assert.ok((await pending.confirmValidatedPending(200)) >= 1);
  assert.equal((await pending.ipDetail(ipId))?.asset.status, 'registered');
});

maybe('account deletion also drops memberships and co-authorship', async () => {
  const owner = identity();
  const member = identity();
  const groupId = await createProject(owner);
  await store!.apply(
    event(owner.seed, {
      type: 'social.group-invite',
      from: owner.did,
      to: member.did,
      groupId,
      inviteeDid: member.did,
      role: 'contributor',
      status: 'pending',
      ts: Date.now(),
    }),
  );
  await store!.apply(
    event(member.seed, {
      type: 'social.group-invite',
      from: member.did,
      to: member.did,
      groupId,
      inviteeDid: member.did,
      role: 'contributor',
      status: 'accepted',
      ts: Date.now(),
    }),
  );
  const ipId = randomBytes(16).toString('hex');
  await store!.apply(
    event(owner.seed, {
      type: 'social.ip-register',
      from: owner.did,
      to: ipId,
      title: 'Shared claim',
      ipKind: 'copyright',
      docHash: randomBytes(32).toString('hex'),
      authors: [owner.did, member.did],
      ts: Date.now(),
    }),
  );
  assert.ok(
    (await store!.projectList({ ownerDid: member.did, limit: 200 })).some(
      (project) => project.projectId === groupId,
    ),
  );
  assert.ok(
    (await store!.ipList({ ownerDid: member.did, limit: 200 })).some(
      (asset) => asset.ipId === ipId,
    ),
  );

  await store!.deleteAccount(member.did);
  assert.equal(
    (await store!.projectList({ ownerDid: member.did, limit: 200 })).some(
      (project) => project.projectId === groupId,
    ),
    false,
  );
  assert.equal(
    (await store!.ipList({ ownerDid: member.did, limit: 200 })).some(
      (asset) => asset.ipId === ipId,
    ),
    false,
  );
});

test.after(async () => {
  if (!pool) return;
  await pool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  await pool.end();
});
