import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { appUrl, createWalletFile, launchBrowser, registerAccount } from './helpers';

const here = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

/**
 * Create one account + wallet file and persist the browser storage state.
 * Individual tests start from this authenticated state; wallet signing is
 * re-unlocked per test through `unlockWallet`.
 */
export default async function globalSetup(): Promise<void> {
  const statePath = path.resolve(
    process.env.E2E_STORAGE_STATE ?? path.join(here, '..', '.auth', 'user.json'),
  );
  mkdirSync(path.dirname(statePath), { recursive: true });

  const browser = await launchBrowser();
  const context = await browser.newContext({
    baseURL: appUrl(),
    viewport: { width: 412, height: 915 },
  });
  const page = await context.newPage();
  try {
    await registerAccount(page);
    await createWalletFile(page);
    await context.storageState({ path: statePath });
    console.log(`[e2e] authenticated state saved to ${statePath}`);
  } finally {
    await browser.close();
  }
}
