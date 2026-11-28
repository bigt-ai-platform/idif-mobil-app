/**
 * Stateless bearer-session verification, compatible with dai's
 * `@dai/did/session` (base64url(JSON).HMAC-SHA256, AUTH_SECRET).
 */
import crypto from 'node:crypto';

const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error('AUTH_SECRET is not set');
  return new TextEncoder().encode(value);
}

function hmac(payload: string): string {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function verifySession(token: string | undefined | null): { did: string } | null {
  if (!token) return null;
  try {
    const idx = token.lastIndexOf('.');
    if (idx === -1) return null;
    const encoded = token.slice(0, idx);
    const sig = token.slice(idx + 1);
    const expected = hmac(encoded);
    if (
      sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    // dai sessions contain exactly {did, iat}; its challenges use the same
    // MAC key but a different payload. A valid MAC alone is not a login.
    if (!payload || Object.keys(payload).length !== 2 || typeof payload.did !== 'string' ||
        !payload.did || !Number.isSafeInteger(payload.iat)) return null;
    const age = Math.floor(Date.now() / 1000) - payload.iat;
    return age >= 0 && age < SESSION_LIFETIME_SECONDS ? { did: payload.did } : null;
  } catch {
    return null;
  }
}

export function bearerDid(headers: Record<string, unknown>): string | null {
  const authz = headers.authorization;
  const token =
    typeof authz === 'string' && authz.startsWith('Bearer ')
      ? authz.slice(7)
      : undefined;
  return verifySession(token)?.did ?? null;
}
