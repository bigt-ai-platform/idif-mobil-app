import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { goTab } from '../helpers';

function collectKeys(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectKeys(entry, out));
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out.push(key);
      collectKeys(entry, out);
    }
  }
  return out;
}

test.describe('account data export', () => {
  test('downloads a complete user-scoped JSON export', async ({ page }) => {
    await page.goto('/');
    await goTab(page, /Profile/i);
    await page.getByText('Settings', { exact: true }).click();
    await page.getByText('Export my data', { exact: true }).click();

    await expect(page.getByTestId('account-export-counts')).toBeVisible();
    await expect(page.getByTestId('account-export-counts')).toContainText(
      /\d+ projects · \d+ ledger records/,
    );

    // Web relies on the signed-in session, so the native credential notice
    // must not be rendered here.
    await expect(
      page.getByText('Authentication required to export your data.'),
    ).toHaveCount(0);

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('account-export-btn').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^idif-export-.+-\d{8}-\d{4}\.json$/,
    );

    const downloadPath = await download.path();
    if (!downloadPath) throw new Error('browser download has no path');
    const payload = JSON.parse(await readFile(downloadPath, 'utf8')) as {
      schema?: unknown;
      schemaVersion?: unknown;
      exportedAt?: unknown;
      did?: unknown;
      profile?: unknown;
      projects?: unknown[];
      ledgerRecords?: unknown[];
      settings?: Record<string, unknown>;
      counts?: { projects?: unknown; records?: unknown };
      note?: unknown;
    };

    expect(payload.schema).toBe('idif.account-export');
    expect(payload.schemaVersion).toBe(1);
    expect(payload.exportedAt).toEqual(expect.any(String));
    expect(payload.did).toMatch(/^did:/);
    expect(payload.profile).toEqual(expect.any(Object));
    expect(Array.isArray(payload.projects)).toBe(true);
    expect(Array.isArray(payload.ledgerRecords)).toBe(true);
    expect(payload.note).toMatch(/does not include secrets/i);
    expect(payload.counts).toEqual({
      projects: payload.projects?.length,
      records: payload.ledgerRecords?.length,
    });

    // Settings are an allowlist: dev simulation state never leaves the app.
    expect(payload.settings).toEqual(
      expect.objectContaining({ locale: expect.any(String) }),
    );
    expect(payload.settings).not.toHaveProperty('simulateFailure');
    expect(payload.settings).not.toHaveProperty('settlementFailureReason');

    const keys = collectKeys(payload);
    for (const secret of [
      'seed',
      'seedHex',
      'privateKey',
      'private_key',
      'mnemonic',
      'recoveryPhrase',
      'password',
      'sessionToken',
      'accessToken',
      'refreshToken',
    ]) {
      expect(keys).not.toContain(secret);
    }
  });
});
