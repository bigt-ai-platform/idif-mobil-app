// @ts-nocheck
/**
 * scripts/generate-licenses.ts
 * Generates assets/licenses.json from installed node_modules.
 * Run: npx ts-node scripts/generate-licenses.ts
 *
 * Output format:
 *   [{ name, version, license, repository?, licenseText? }]
 */

import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..');
const NODE_MODULES = path.join(ROOT, 'node_modules');
const OUTPUT = path.join(ROOT, 'assets', 'licenses.json');
const PACKAGE_JSON = path.join(ROOT, 'package.json');

interface LicenseEntry {
  name: string;
  version: string;
  license: string;
  repository?: string;
  licenseText?: string;
}

function readJson(filePath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function readLicenseText(pkgDir: string): string | undefined {
  const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'licence', 'licence.md'];
  for (const name of candidates) {
    const p = path.join(pkgDir, name);
    if (fs.existsSync(p)) {
      try {
        return fs.readFileSync(p, 'utf8').slice(0, 4000); // cap at 4KB
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

const pkg = readJson(PACKAGE_JSON);
if (!pkg) {
  console.error('Could not read package.json');
  process.exit(1);
}

const deps = {
  ...((pkg as any).dependencies ?? {}),
  ...((pkg as any).devDependencies ?? {}),
};

const entries: LicenseEntry[] = [];

for (const depName of Object.keys(deps)) {
  const pkgDir = path.join(NODE_MODULES, depName);
  const depPkg = readJson(path.join(pkgDir, 'package.json'));
  if (!depPkg) continue;

  const license =
    typeof depPkg.license === 'string'
      ? depPkg.license
      : typeof (depPkg as any).licenses === 'string'
        ? (depPkg as any).licenses
        : 'Unknown';

  const repository =
    typeof depPkg.repository === 'string'
      ? depPkg.repository
      : typeof (depPkg as any).repository === 'object' && (depPkg as any).repository?.url
        ? (depPkg as any).repository.url
        : undefined;

  entries.push({
    name: depName,
    version: String(depPkg.version ?? 'unknown'),
    license,
    repository,
    licenseText: readLicenseText(pkgDir),
  });
}

entries.sort((a, b) => a.name.localeCompare(b.name));

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, JSON.stringify(entries, null, 2));
console.log(`Wrote ${entries.length} license entries to ${OUTPUT}`);
