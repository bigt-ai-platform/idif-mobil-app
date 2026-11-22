/**
 * Typed HTTP layer for the dai services.
 *
 * Native clients authenticate with a bearer session token minted by
 * challenge-response (`POST /challenge` → sign nonce → `POST /verify`).
 * Cookies are not used on mobile.
 */
import { BACKEND_TIMEOUT_MS, backendUrls, type BackendRole } from './config';
import {
  ensureIdentity,
  getSessionToken,
  sessionDid,
  setSessionToken,
  signLoginChallenge,
} from './identity';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  token?: string | null;
  timeoutMs?: number;
  /** internal 401 → re-login → retry (default true when a token is attached) */
  retryAuth?: boolean;
}

function url(role: BackendRole, path: string): string {
  return `${backendUrls[role]}${path.startsWith('/') ? path : `/${path}`}`;
}

async function rawRequest(role: BackendRole, path: string, opts: RequestOptions): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? BACKEND_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { accept: 'application/json', ...(opts.headers ?? {}) };
    if (opts.token) headers.authorization = `Bearer ${opts.token}`;
    let body: BodyInit | undefined;
    if (opts.body !== undefined) {
      if (typeof opts.body === 'string' || opts.body instanceof Uint8Array) body = opts.body as BodyInit;
      else {
        headers['content-type'] = 'application/json';
        body = JSON.stringify(opts.body);
      }
    }
    return await fetch(url(role, path), {
      method: opts.method ?? (body ? 'POST' : 'GET'),
      headers,
      body,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(`Request timed out (${role}${path})`, 0);
    }
    throw new ApiError(
      error instanceof Error ? error.message : `Network error (${role}${path})`,
      0,
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if (typeof record.error === 'string') return record.error;
    if (typeof record.reason === 'string') return record.reason;
    if (typeof record.message === 'string') return record.message;
  }
  return fallback;
}

let loginInFlight: Promise<string> | null = null;

/** Mint (or reuse) a bearer session token for the device identity. */
export async function login(): Promise<string> {
  if (loginInFlight) return loginInFlight;
  loginInFlight = (async () => {
    const identity = await ensureIdentity();
    const challengeRes = await rawRequest('auth', '/challenge', {
      method: 'POST',
      body: { did: identity.did },
    });
    const challengeBody = await parseBody(challengeRes);
    if (!challengeRes.ok) {
      throw new ApiError(
        errorMessage(challengeBody, 'Could not start the login challenge.'),
        challengeRes.status,
        challengeBody,
      );
    }
    const { nonce, token: challengeToken } = challengeBody as { nonce?: string; token?: string };
    if (!nonce || !challengeToken) throw new ApiError('Invalid challenge response.', 500);

    const { signature } = await signLoginChallenge(nonce);
    const verifyRes = await rawRequest('auth', '/verify', {
      method: 'POST',
      body: {
        did: identity.did,
        nonce,
        signature,
        token: challengeToken,
        // Ed25519 did:key — the auth service verifies it via the DID codec.
        scheme: 'ed25519',
      },
    });
    const verifyBody = await parseBody(verifyRes);
    if (!verifyRes.ok) {
      throw new ApiError(
        errorMessage(verifyBody, 'Login was rejected.'),
        verifyRes.status,
        verifyBody,
      );
    }
    const session = (verifyBody as { token?: string }).token;
    if (!session) throw new ApiError('Login returned no session token.', 500);
    await setSessionToken(session);
    return session;
  })().finally(() => {
    loginInFlight = null;
  });
  return loginInFlight;
}

/** Ensure a token exists and belongs to the current device DID. */
export async function ensureSession(): Promise<string> {
  const identity = await ensureIdentity();
  const token = await getSessionToken();
  if (token && sessionDid(token) === identity.did) return token;
  if (token) await setSessionToken(null);
  return login();
}

/** Authenticated request with a single re-login retry on 401. */
export async function request<T>(
  role: BackendRole,
  path: string,
  opts: RequestOptions = {},
): Promise<T> {
  const authed = opts.token !== null;
  let token = opts.token ?? (authed ? await ensureSession() : null);
  let res = await rawRequest(role, path, { ...opts, token });

  if (res.status === 401 && authed && opts.retryAuth !== false) {
    await setSessionToken(null);
    token = await login();
    res = await rawRequest(role, path, { ...opts, token });
  }

  const body = await parseBody(res);
  if (!res.ok) {
    throw new ApiError(errorMessage(body, `Request failed (${res.status})`), res.status, body);
  }
  return body as T;
}

export function getJson<T>(role: BackendRole, path: string): Promise<T> {
  return request<T>(role, path, { method: 'GET' });
}

export function postJson<T>(role: BackendRole, path: string, body: unknown): Promise<T> {
  return request<T>(role, path, { method: 'POST', body });
}

/** Unauthenticated request (public reads, challenge/verify). */
export function publicGet<T>(role: BackendRole, path: string): Promise<T> {
  return request<T>(role, path, { method: 'GET', token: null });
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getSessionToken();
  if (!token) return false;
  const identity = await ensureIdentity();
  return sessionDid(token) === identity.did;
}
