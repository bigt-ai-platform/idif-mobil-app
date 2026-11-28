import assert from 'node:assert/strict';
import test from 'node:test';
import { buildServer } from './server.ts';
import type { CrashReportInput } from './crash.ts';

function fakeStore() {
  const saved: Array<CrashReportInput & { id: string; receivedAt: string }> = [];
  return {
    saved,
    store: {
      recordCount: async () => 0,
      recordCrashReport: async (report: CrashReportInput) => {
        const id = String(saved.length + 1);
        saved.push({ ...report, id, receivedAt: new Date().toISOString() });
        return { id };
      },
      crashReports: async (limit = 50) => saved.slice(0, limit),
    },
  };
}

function payload(overrides: Record<string, unknown> = {}) {
  return {
    message: 'render boom',
    stack: 'Error: render boom',
    componentStack: '\n    in App',
    source: 'error-boundary',
    ts: '2026-11-28T10:00:00.000Z',
    appVersion: '1.0.4',
    build: '1000004',
    platform: 'android',
    appEnv: 'production',
    ...overrides,
  };
}

test('POST /crashes stores a valid report', async () => {
  const { saved, store } = fakeStore();
  const app = buildServer(store as never);
  const response = await app.inject({
    method: 'POST',
    url: '/crashes',
    payload: payload(),
  });
  assert.equal(response.statusCode, 202);
  assert.deepEqual(response.json(), { accepted: true, id: '1' });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].message, 'render boom');
  await app.close();
});

test('POST /crashes rejects an invalid report', async () => {
  const { saved, store } = fakeStore();
  const app = buildServer(store as never);
  const response = await app.inject({
    method: 'POST',
    url: '/crashes',
    payload: payload({ source: 'console' }),
  });
  assert.equal(response.statusCode, 400);
  assert.match(response.json().error, /source/);
  assert.equal(saved.length, 0);
  await app.close();
});

test('GET /crashes requires the operator confirmation token', async () => {
  const { store } = fakeStore();
  const app = buildServer(store as never);
  const previous = process.env.IDIF_CONFIRM_TOKEN;
  process.env.IDIF_CONFIRM_TOKEN = 'test-confirm-token';
  try {
    const denied = await app.inject({ method: 'GET', url: '/crashes' });
    assert.equal(denied.statusCode, 401);

    await app.inject({ method: 'POST', url: '/crashes', payload: payload() });
    const allowed = await app.inject({
      method: 'GET',
      url: '/crashes?limit=10',
      headers: { 'x-idif-confirm-token': 'test-confirm-token' },
    });
    assert.equal(allowed.statusCode, 200);
    assert.equal(allowed.json().items.length, 1);
    assert.equal(allowed.json().items[0].message, 'render boom');
  } finally {
    if (previous === undefined) delete process.env.IDIF_CONFIRM_TOKEN;
    else process.env.IDIF_CONFIRM_TOKEN = previous;
    await app.close();
  }
});
