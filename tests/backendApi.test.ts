/**
 * Auth + write-path smoke tests against a mocked dai backend.
 * These pin the wire contract: challenge/verify login, bearer session reuse,
 * and the signed `social.*` event body posted to graph-indexer.
 */
import * as SecureStore from 'expo-secure-store';
import { recordDigestHex, verifyDigestHex } from '@/services/backend/did';
import { login } from '@/services/backend/http';
import { listIps, registerIp } from '@/services/backend/api';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
    __store: store,
  };
});

const DID = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';
const NONCE = 'ab'.repeat(32);

function tokenFor(did: string): string {
  const payload = btoa(JSON.stringify({ did, iat: Date.now() }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${payload}.fake-hmac`;
}

function seedHex(): string {
  return Array.from(new Uint8Array(32).fill(9))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function json(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe('backend wire contract', () => {
  let fetchMock: jest.Mock;

  beforeAll(() => {
    const secure = SecureStore as unknown as { __store: Map<string, string> };
    secure.__store.set('idif-identity-seed', seedHex());
  });

  beforeEach(() => {
    fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (url.endsWith('/challenge')) return json({ nonce: NONCE, expiresAt: Date.now() + 60_000, token: 'challenge-token' });
      if (url.endsWith('/verify')) {
        const valid = verifyDigestHex(body.did, body.nonce, body.signature);
        return valid ? json({ success: true, did: body.did, token: tokenFor(body.did) }) : json({ error: 'Invalid signature' }, 401);
      }
      if (url.includes('/ip')) return json({ items: [] });
      if (url.endsWith('/events')) return json({ applied: true }, 201);
      return json({ error: `unexpected ${url}` }, 404);
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  it('logs in with an Ed25519 challenge signature and reuses the bearer token', async () => {
    const token = await login();
    expect(token).toContain('.');

    const challenge = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/challenge'));
    expect(JSON.parse(String(challenge?.[1]?.body))).toEqual({ did: DID });

    const verify = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/verify'));
    const verifyBody = JSON.parse(String(verify?.[1]?.body));
    expect(verifyBody.scheme).toBe('ed25519');
    expect(verifyDigestHex(DID, verifyBody.nonce, verifyBody.signature)).toBe(true);

    await listIps();
    const ipCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/ip'));
    expect((ipCall?.[1]?.headers as Record<string, string>).authorization).toBe(`Bearer ${token}`);
  });

  it('anchors a signed social.ip-register event', async () => {
    const result = await registerIp({
      title: 'AquaLoop atmospheric water harvester',
      ipKind: 'patent',
      authors: [DID, 'did:idif:invalid'],
      license: 'proprietary',
      jurisdictions: ['US', 'EP'],
    });

    const eventCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/events'));
    const event = JSON.parse(String(eventCall?.[1]?.body));
    expect(event.memoKey).toBe('social.v1');
    expect(event.txid).toMatch(/^[0-9a-f]{64}$/);

    const record = JSON.parse(event.memoValue);
    expect(record.type).toBe('social.ip-register');
    expect(record.from).toBe(DID);
    expect(record.to).toBe(result.ipId);
    expect(record.authors).toEqual([DID]);
    expect(record.docHash).toMatch(/^[0-9a-f]{64}$/);
    expect(record.sigScheme).toBe('ed25519');
    // Signature is over the canonical record digest, excluding sig fields.
    expect(verifyDigestHex(DID, recordDigestHex(record), record.sig)).toBe(true);
  });
});
