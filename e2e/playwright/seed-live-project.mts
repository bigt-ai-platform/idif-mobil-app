/**
 * Live E2E fixture: create a project owned by a *second* DID.
 *
 * The project-application spec needs a project the signed-in Playwright user
 * does not own. Publishing through the UI in global setup would work but is
 * slow and brittle, so this script talks to the same auth/indexer endpoints the
 * app uses and anchors a real `social.group-create` + `social.project` pair.
 *
 * It prints one JSON object on stdout:
 *   { did, groupId, projectId, title, txid }
 *
 * Run with Node 22 type stripping:
 *   node --experimental-strip-types e2e/playwright/seed-live-project.mts
 */
import { randomBytes } from 'node:crypto';
import {
  didFromSeed,
  recordDigestHex,
  signChallengeHex,
  signDigestHex,
} from '../../services/backend/did.ts';

const AUTH_URL = (process.env.EXPO_PUBLIC_AUTH_URL ?? 'http://127.0.0.1:8101').replace(/\/+$/, '');
const IDIF_URL = (process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110').replace(/\/+$/, '');

function hex(bytes: number): string {
  return randomBytes(bytes).toString('hex');
}

async function postJson(url: string, body: unknown, token?: string): Promise<unknown> {
  return postWithHeaders(url, body, token ? { authorization: `Bearer ${token}` } : {});
}

async function postTrusted(url: string, body: unknown): Promise<unknown> {
  return postWithHeaders(url, body, {
    'x-idif-confirm-token':
      process.env.IDIF_CONFIRM_TOKEN ?? 'local-dev-idif-confirm',
  });
}

async function postWithHeaders(
  url: string,
  body: unknown,
  headers: Record<string, string>,
): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // keep the raw body for the error message
  }
  if (!res.ok) {
    throw new Error(`${url} -> ${res.status}: ${text.slice(0, 300)}`);
  }
  return parsed;
}

async function login(seed: Uint8Array, did: string): Promise<string> {
  const challenge = (await postJson(`${AUTH_URL}/challenge`, { did })) as {
    nonce?: string;
    token?: string;
  };
  if (!challenge.nonce || !challenge.token) {
    throw new Error('auth challenge returned no nonce/token');
  }
  const verified = (await postJson(`${AUTH_URL}/verify`, {
    did,
    nonce: challenge.nonce,
    signature: signChallengeHex(seed, challenge.nonce),
    token: challenge.token,
    scheme: 'ed25519',
  })) as { token?: string };
  if (!verified.token) throw new Error('auth verify returned no session token');
  return verified.token;
}

async function anchor(seed: Uint8Array, token: string, record: Record<string, unknown>): Promise<string> {
  const signed = {
    ...record,
    sig: signDigestHex(seed, recordDigestHex(record)),
    sigScheme: 'ed25519',
  };
  const txid = hex(32);
  await postJson(
    `${IDIF_URL}/events`,
    { txid, memoKey: 'social.v1', memoValue: JSON.stringify(signed), final: true },
    token,
  );
  return txid;
}

async function main(): Promise<void> {
  const seed = randomBytes(32);
  const did = didFromSeed(seed);
  const token = await login(seed, did);

  const nonce = new Date().toISOString().slice(11, 19).replace(/:/g, '');
  const title = `E2E Open Project ${nonce}`;
  const groupId = hex(32);
  const ts = Date.now();

  await anchor(seed, token, {
    type: 'social.group-create',
    from: did,
    to: groupId,
    policy: 'invite',
    displayName: title.slice(0, 64),
    ts,
  });

  const txid = await anchor(seed, token, {
    type: 'social.project',
    from: did,
    to: groupId,
    groupId,
    title,
    status: 'active',
    stage: 'idea',
    visibility: 'public',
    ts: ts + 1,
  });

  // Campaign + billing fixtures for the campaign/pledge/billing specs.
  const planId = hex(16);
  const campaignId = hex(16);
  const paymentRequestId = hex(16);
  const campaignTitle = `E2E Campaign ${nonce}`;
  const subscriptionTxRef = `SEED-SUB-${nonce}`;
  const pledgeTxRef = `SEED-PLEDGE-${nonce}`;

  await anchor(seed, token, {
    type: 'social.subscription-plan',
    from: did,
    to: planId,
    tier: 'Freelancer',
    priceMonthly: 38,
    priceYearly: 410,
    currency: 'BIG',
    status: 'active',
    ts: ts + 2,
  });

  await postJson(
    `${IDIF_URL}/billing/verify`,
    { txRef: subscriptionTxRef, did, planId, amount: 38 },
    token,
  );

  await anchor(seed, token, {
    type: 'social.subscription',
    from: did,
    to: planId,
    subscriber: did,
    periodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    txRef: subscriptionTxRef,
    status: 'active',
    ts: ts + 3,
  });

  await anchor(seed, token, {
    type: 'social.campaign',
    from: did,
    to: campaignId,
    campaignId,
    groupId,
    title: campaignTitle,
    campaignModel: 'reward',
    goal: 5000,
    currency: 'BIG',
    status: 'open',
    deadline: Date.now() + 30 * 24 * 60 * 60 * 1000,
    ts: ts + 4,
  });

  await anchor(seed, token, {
    type: 'social.campaign-update',
    from: did,
    to: campaignId,
    body: 'E2E campaign update: prototype milestone reached.',
    status: 'open',
    ts: ts + 5,
  });

  await anchor(seed, token, {
    type: 'social.campaign-milestone',
    from: did,
    to: campaignId,
    index: 0,
    title: 'Prototype',
    amount: 1000,
    currency: 'BIG',
    status: 'reached',
    ts: ts + 6,
  });

  await anchor(seed, token, {
    type: 'social.pledge',
    from: did,
    to: campaignId,
    amount: 250,
    currency: 'BIG',
    txRef: pledgeTxRef,
    anon: false,
    status: 'pending',
    ts: ts + 7,
  });
  // Raised counts only verifier-settled pledges.
  await postTrusted(`${IDIF_URL}/pledges/${campaignId}/settle`, {
    backerDid: did,
    txRef: pledgeTxRef,
    amount: 250,
    currency: 'BIG',
    payeeDid: did,
  });

  await anchor(seed, token, {
    type: 'social.payment-request',
    from: did,
    to: paymentRequestId,
    toDid: did,
    amount: 99,
    currency: 'BIG',
    description: 'E2E invoice',
    due: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'open',
    ts: ts + 8,
  });

  process.stdout.write(
    `${JSON.stringify({
      did,
      groupId,
      projectId: groupId,
      title,
      txid,
      planId,
      token,
      campaignId,
      campaignTitle,
      paymentRequestId,
    })}\n`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
