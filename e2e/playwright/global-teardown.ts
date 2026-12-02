import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const here = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

function readState(pathname: string): { origins?: Array<{ localStorage?: Array<{ name: string; value: string }> }> } | null {
  if (!existsSync(pathname)) return null;
  try {
    return JSON.parse(readFileSync(pathname, 'utf8')) as ReturnType<typeof readState>;
  } catch {
    return null;
  }
}

function tokenFromState(pathname: string): string | null {
  const state = readState(pathname);
  for (const origin of state?.origins ?? []) {
    for (const entry of origin.localStorage ?? []) {
      if (entry.name === 'idif_session_token' && entry.value) return entry.value;
    }
  }
  return null;
}

async function deleteAccount(base: string, token: string, label: string): Promise<void> {
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/account/delete`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: '{}',
    });
    console.log(`[e2e cleanup] ${label}: ${res.status} ${(await res.text()).slice(0, 160)}`);
  } catch (error) {
    console.warn(`[e2e cleanup] ${label} failed:`, error instanceof Error ? error.message : error);
  }
}

/**
 * Delete the test accounts' server-side projections after a live run.
 *
 * On-chain records are immutable; this removes the IDIF projections
 * (projects, IPs, campaigns, pledges, KYC, …) and device tokens so the next
 * run starts from a clean database. The infrastructure runner stops the
 * containers afterwards.
 */
export default async function globalTeardown(): Promise<void> {
  if (process.env.E2E_MODE !== 'live') return;

  const base = process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110';
  const storageState = path.resolve(
    process.env.E2E_STORAGE_STATE ?? path.join(here, '..', '.auth', 'user.json'),
  );
  const ownerState = path.join(here, '..', '.auth', 'live-owner.json');

  const mainToken = tokenFromState(storageState) ?? process.env.E2E_SESSION_TOKEN;
  if (mainToken) await deleteAccount(base, mainToken, 'main test account');
  else console.warn('[e2e cleanup] no main session token found');

  const ownerToken = process.env.E2E_LIVE_OWNER_TOKEN;
  if (ownerToken) await deleteAccount(base, ownerToken, 'seeded project owner');
  else console.warn('[e2e cleanup] no seeded owner token found');

  // Never leave session tokens / seeds behind in the workspace.
  for (const file of [storageState, ownerState]) {
    try {
      rmSync(file, { force: true });
    } catch {
      // best effort
    }
  }
}
