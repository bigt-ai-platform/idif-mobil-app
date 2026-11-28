import { expect, test } from '@playwright/test';

/**
 * Live-only smoke: the app's web origin must be able to reach the three
 * backends used in production (l1-social via feed-api, l1-order, dai).
 */
test.describe('live backend', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires ./e2e/infra.sh up (l1-social + l1-order + dai)',
  );

  test('auth, feed, dai and idif answer on the local stack', async ({ request }) => {
    for (const url of [
      'http://127.0.0.1:8101/healthz',
      'http://127.0.0.1:8102/healthz',
      'http://127.0.0.1:8103/healthz',
      'http://127.0.0.1:8104/healthz',
      'http://127.0.0.1:8106/healthz',
      'http://127.0.0.1:8110/healthz',
    ]) {
      const res = await request.get(url);
      expect(res.ok(), `${url} -> ${res.status()}`).toBeTruthy();
    }

    // IDIF projections must be present in the IDIF-owned backend; dai removed
    // them in ad0adf1 and the live suite depends on the extraction.
    for (const path of ['/ip?limit=1', '/projects?limit=1', '/campaigns?limit=1', '/plans']) {
      const res = await request.get(`http://127.0.0.1:8110${path}`);
      expect(res.ok(), `${path} -> ${res.status()}`).toBeTruthy();
    }

    const publicFeed = await request.get('http://127.0.0.1:8104/feeds/public?limit=1');
    expect(publicFeed.ok()).toBeTruthy();
    const body = (await publicFeed.json()) as { items?: unknown[] };
    expect(Array.isArray(body.items)).toBeTruthy();
  });
});
