import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { buildServer } from './server.ts';

const SECRET = 'report-route-test-secret';
process.env.AUTH_SECRET = SECRET;

const DID = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';

function session(did = DID): string {
  const payload = Buffer.from(JSON.stringify({ did, iat: Math.floor(Date.now() / 1000) })).toString(
    'base64url',
  );
  const sig = createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function fakeStore() {
  const reports: Array<{
    id: string;
    reporterDid: string;
    targetId: string;
    targetType: string;
    reason: string;
    details: string | null;
    status: string;
    createdAt: string;
  }> = [];
  let deletions = 0;
  const userState = new Map<string, unknown>();
  return {
    reports,
    userState,
    get deletions() {
      return deletions;
    },
    store: {
      recordContentReport: async (input: {
        reporterDid: string;
        targetId: string;
        targetType: string;
        reason: string;
        details?: string | null;
      }) => {
        const id = String(reports.length + 1);
        reports.push({
          id,
          reporterDid: input.reporterDid,
          targetId: input.targetId,
          targetType: input.targetType,
          reason: input.reason,
          details: input.details ?? null,
          status: 'submitted',
          createdAt: new Date().toISOString(),
        });
        return { id };
      },
      contentReports: async (limit = 50) => reports.slice(0, limit),
      getUserState: async (_did: string, key: string) => userState.get(key) ?? null,
      setUserState: async (_did: string, key: string, value: unknown) => {
        userState.set(key, value);
        return value;
      },
      accountExport: async (did: string) => ({ did, exportedAt: new Date().toISOString() }),
      deleteAccount: async (did: string) => {
        deletions += 1;
        return {
          reference: `DEL-${did.slice(-6)}`,
          removedProjects: 2,
          removedIps: 1,
          removedPush: 3,
        };
      },
    },
  };
}

test('POST /reports requires an authenticated session', async () => {
  const { store } = fakeStore();
  const app = buildServer(store as never);
  const response = await app.inject({
    method: 'POST',
    url: '/reports',
    payload: { targetId: 'post-1', targetType: 'post', reason: 'spam' },
  });
  assert.equal(response.statusCode, 401);
  await app.close();
});

test('a report sent by the app appears in the operator listing', async () => {
  const { reports, store } = fakeStore();
  const app = buildServer(store as never);
  const previous = process.env.IDIF_CONFIRM_TOKEN;
  process.env.IDIF_CONFIRM_TOKEN = 'test-confirm-token';
  try {
    const sent = await app.inject({
      method: 'POST',
      url: '/reports',
      headers: { authorization: `Bearer ${session()}` },
      payload: {
        targetId: 'post-42',
        targetType: 'post',
        reason: 'harassment',
        details: 'Targeted abuse',
      },
    });
    assert.equal(sent.statusCode, 201);
    assert.equal(reports.length, 1);

    const denied = await app.inject({ method: 'GET', url: '/reports' });
    assert.equal(denied.statusCode, 401);

    const listed = await app.inject({
      method: 'GET',
      url: '/reports?limit=10',
      headers: { 'x-idif-confirm-token': 'test-confirm-token' },
    });
    assert.equal(listed.statusCode, 200);
    const items = (listed.json() as { items: typeof reports }).items;
    assert.equal(items.length, 1);
    assert.equal(items[0].targetId, 'post-42');
    assert.equal(items[0].reporterDid, DID);
    assert.equal(items[0].reason, 'harassment');
  } finally {
    if (previous === undefined) delete process.env.IDIF_CONFIRM_TOKEN;
    else process.env.IDIF_CONFIRM_TOKEN = previous;
    await app.close();
  }
});

test('POST /account/delete returns the server reference', async () => {
  const { store } = fakeStore();
  const app = buildServer(store as never);
  const response = await app.inject({
    method: 'POST',
    url: '/account/delete',
    headers: { authorization: `Bearer ${session()}` },
  });
  assert.equal(response.statusCode, 200);
  const body = response.json() as { ok: boolean; referenceId: string };
  assert.equal(body.ok, true);
  assert.match(body.referenceId, /^DEL-/);
  await app.close();
});

test('user preferences round-trip through the authenticated endpoint', async () => {
  const { store } = fakeStore();
  const app = buildServer(store as never);
  const auth = { authorization: `Bearer ${session()}` };

  const saved = await app.inject({
    method: 'PUT',
    url: '/user-state/follows',
    headers: auth,
    payload: { value: [DID] },
  });
  assert.equal(saved.statusCode, 200);

  const loaded = await app.inject({
    method: 'GET',
    url: '/user-state/follows',
    headers: auth,
  });
  assert.equal(loaded.statusCode, 200);
  assert.deepEqual((loaded.json() as { value: string[] }).value, [DID]);

  const anonymous = await app.inject({
    method: 'GET',
    url: '/user-state/follows',
  });
  assert.equal(anonymous.statusCode, 401);
  await app.close();
});

test('GET /account/export is scoped to the session DID', async () => {
  const { store } = fakeStore();
  const app = buildServer(store as never);
  const response = await app.inject({
    method: 'GET',
    url: '/account/export',
    headers: { authorization: `Bearer ${session()}` },
  });
  assert.equal(response.statusCode, 200);
  assert.equal((response.json() as { did: string }).did, DID);
  await app.close();
});
