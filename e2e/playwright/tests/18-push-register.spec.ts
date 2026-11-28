import { expect, test } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import {
  didFromSeed,
  sha256Hex,
  signDigestHex,
  utf8,
} from '../../../services/backend/did';

function signedPush(did: string, seed: Uint8Array, token: string, platform: string) {
  const ts = Date.now();
  const message = `idif-push:${did}:${token}:${platform}:${ts}`;
  return {
    did,
    token,
    platform,
    ts,
    sig: signDigestHex(seed, sha256Hex(utf8(message))),
  };
}

test.describe('push registration', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the live IDIF backend',
  );

  test('registers and upserts a signed device token', async ({ request }) => {
    const seed = randomBytes(32);
    const did = didFromSeed(seed);
    const token = `ExponentPushToken[e2e-${Date.now().toString(36)}]`;

    const first = await request.post('http://127.0.0.1:8110/push/register', {
      data: signedPush(did, seed, token, 'android'),
    });
    expect(first.ok()).toBeTruthy();
    const firstBody = (await first.json()) as { ok: boolean; devices: number };
    expect(firstBody.ok).toBe(true);
    expect(firstBody.devices).toBe(1);

    const same = await request.post('http://127.0.0.1:8110/push/register', {
      data: signedPush(did, seed, token, 'ios'),
    });
    const sameBody = (await same.json()) as { devices: number };
    expect(sameBody.devices).toBe(1);

    const bad = await request.post('http://127.0.0.1:8110/push/register', {
      data: { ...signedPush(did, seed, token, 'android'), sig: '00' },
    });
    expect(bad.status()).toBe(401);
  });
});
