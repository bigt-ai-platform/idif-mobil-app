import fs from 'fs';
import path from 'path';
import en from '@/locales/en.json';
import {
  canAutoCompleteStubKyc,
  canSimulateWalletHandoff,
  demoDataAllowed,
} from '@/utils/releaseSafety';

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

function sourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.expo', 'android', 'ios', 'out', 'web-build'].includes(entry.name)) {
        return [];
      }
      return sourceFiles(full);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe('release safety guards', () => {
  it('disables local demo data in a live release', () => {
    expect(demoDataAllowed(true, true, false)).toBe(false);
    expect(demoDataAllowed(false, true, false)).toBe(false);
  });

  it('keeps local demo data available in mock and developer builds', () => {
    expect(demoDataAllowed(true, false, false)).toBe(true);
    expect(demoDataAllowed(true, true, true)).toBe(true);
  });

  it('never simulates a wallet handoff in a live release', () => {
    expect(canSimulateWalletHandoff(true, false)).toBe(false);
    expect(canSimulateWalletHandoff(true, true)).toBe(true);
    expect(canSimulateWalletHandoff(false, false)).toBe(true);
  });

  it('never completes the stub KYC flow in a live release', () => {
    expect(canAutoCompleteStubKyc(true, false)).toBe(false);
    expect(canAutoCompleteStubKyc(true, true)).toBe(true);
    expect(canAutoCompleteStubKyc(false, false)).toBe(true);
  });

  it('defines every literal t() key used by shipped code in en.json', () => {
    const keys = new Set(flattenKeys(en));
    const pattern = /\bt\(\s*(['"])([A-Za-z0-9_.-]+)\1/g;
    const missing: string[] = [];

    for (const dir of ['app', 'components', 'hooks', 'services', 'store', 'utils']) {
      for (const file of sourceFiles(path.join(process.cwd(), dir))) {
        const source = fs.readFileSync(file, 'utf8');
        for (const match of source.matchAll(pattern)) {
          if (!keys.has(match[2])) {
            missing.push(`${path.relative(process.cwd(), file)}: ${match[2]}`);
          }
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('serves Android asset links for the release signing certificate', () => {
    const assetLinks = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json'),
        'utf8',
      ),
    ) as Array<{
      target: { package_name: string; sha256_cert_fingerprints: string[] };
    }>;
    const pinned = fs
      .readFileSync(path.join(process.cwd(), 'signing.sha256'), 'utf8')
      .replace(/[^0-9a-fA-F]/g, '')
      .toLowerCase();
    const fingerprints = assetLinks[0].target.sha256_cert_fingerprints.map((value) =>
      value.replace(/[^0-9a-fA-F]/g, '').toLowerCase(),
    );
    expect(assetLinks[0].target.package_name).toBe('com.idif.app');
    expect(fingerprints).toContain(pinned);
  });

  it('renders the invitee accept screen for /join links', () => {
    const route = fs.readFileSync(
      path.join(process.cwd(), 'app', 'join', '[code].tsx'),
      'utf8',
    );
    expect(route).toContain('JoinInviteScreen');
    expect(route).not.toContain('InviteCollaboratorScreen');
  });
});
