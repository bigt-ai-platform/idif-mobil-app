#!/usr/bin/env node
/**
 * Signing guard for the IDIF Android release.
 *
 *   node scripts/signing.mjs keystore            # verify keystore.properties
 *   node scripts/signing.mjs artifact app.apk    # verify a built APK/AAB
 *   node scripts/signing.mjs fingerprint         # print the pinned fingerprint
 *
 * `signing.sha256` (committed) is the single allowed certificate. Every release
 * build must carry it, otherwise Android rejects the next in-place upgrade with
 * INSTALL_FAILED_UPDATE_INCOMPATIBLE and users need a data-wiping uninstall.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, delimiter, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PIN_FILE = join(ROOT, 'signing.sha256');
const PROPS_FILE = join(ROOT, 'keystore.properties');

function fail(message) {
  console.error(`signing: ${message}`);
  process.exit(1);
}

function normalizeFingerprint(value) {
  return value.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
}

function readProps() {
  const props = {};
  if (existsSync(PROPS_FILE)) {
    for (const raw of readFileSync(PROPS_FILE, 'utf8').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      props[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
    }
  }
  const merged = {
    storeFile: process.env.KEYSTORE_FILE || props.storeFile,
    storePassword: process.env.KEYSTORE_PASSWORD || props.storePassword,
    keyAlias: process.env.KEY_ALIAS || props.keyAlias,
    keyPassword: process.env.KEY_PASSWORD || props.keyPassword || process.env.KEYSTORE_PASSWORD || props.storePassword,
  };
  for (const [key, value] of Object.entries(merged)) {
    if (!value) fail(`missing ${key} (keystore.properties or env)`);
  }
  if (!isAbsolute(merged.storeFile)) {
    fail(`storeFile must be an absolute path (got ${merged.storeFile})`);
  }
  return merged;
}

function javaTool(name) {
  const home = process.env.JAVA_HOME;
  if (home) {
    const candidate = join(home, 'bin', name);
    if (existsSync(candidate)) return candidate;
  }
  return name;
}

function keystoreFingerprint(props) {
  if (!existsSync(props.storeFile)) fail(`keystore not found: ${props.storeFile}`);
  let out;
  try {
    out = execFileSync(
      javaTool('keytool'),
      ['-list', '-v', '-keystore', props.storeFile, '-alias', props.keyAlias, '-storepass', props.storePassword],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    fail(`keytool failed for ${props.storeFile}: ${error.stderr || error.message}`);
  }
  const match = out.match(/SHA256:\s*([0-9A-F:]+)/i);
  if (!match) fail('could not read the SHA256 fingerprint from keytool');
  return normalizeFingerprint(match[1]);
}

function pinnedFingerprint() {
  if (!existsSync(PIN_FILE)) fail(`missing ${PIN_FILE}`);
  const value = normalizeFingerprint(readFileSync(PIN_FILE, 'utf8'));
  if (value.length !== 64) fail(`${PIN_FILE} must hold one lowercase sha256 hex fingerprint`);
  return value;
}

function findApksigner() {
  const homes = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    join(process.env.HOME || '', 'android-sdk'),
    join(process.env.HOME || '', 'develop/android-sdk'),
    join(process.env.HOME || '', 'Android/Sdk'),
    '/opt/android-sdk',
    '/usr/lib/android-sdk',
  ].filter(Boolean);
  for (const home of homes) {
    const buildTools = join(home, 'build-tools');
    if (!existsSync(buildTools)) continue;
    const versions = readdirSync(buildTools).sort((a, b) => {
      const pa = a.split('.').map(Number);
      const pb = b.split('.').map(Number);
      for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
        const d = (pa[i] || 0) - (pb[i] || 0);
        if (d) return d;
      }
      return 0;
    });
    for (const version of versions.reverse()) {
      for (const name of ['apksigner', 'apksigner.bat']) {
        const candidate = join(buildTools, version, name);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  try {
    return execFileSync('sh', ['-c', 'command -v apksigner'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function artifactFingerprint(file) {
  if (!existsSync(file)) fail(`artifact not found: ${file}`);
  const apksigner = findApksigner();
  if (apksigner) {
    let out = '';
    try {
      // The apksigner launcher resolves `java` from PATH, not JAVA_HOME.
      const env = { ...process.env };
      if (process.env.JAVA_HOME) {
        env.PATH = `${join(process.env.JAVA_HOME, 'bin')}${delimiter}${env.PATH ?? ''}`;
      }
      out = execFileSync(apksigner, ['verify', '--print-certs', file], {
        encoding: 'utf8',
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      out = String(error.stdout || '') + String(error.stderr || '');
    }
    const match = out.match(/certificate SHA-256 digest:\s*([0-9a-fA-F]+)/i);
    if (match) return normalizeFingerprint(match[1]);
  }
  // AAB / JAR-signed fallback.
  try {
    const out = execFileSync(javaTool('keytool'), ['-printcert', '-jarfile', file], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const match = out.match(/SHA256:\s*([0-9A-F:]+)/i);
    if (match) return normalizeFingerprint(match[1]);
  } catch {
    /* fall through */
  }
  fail(`no certificate fingerprint found in ${file}`);
}

const [command, target] = process.argv.slice(2);
try {
  if (command === 'fingerprint') {
    console.log(pinnedFingerprint());
  } else if (command === 'keystore') {
    const props = readProps();
    const actual = keystoreFingerprint(props);
    const expected = pinnedFingerprint();
    if (actual !== expected) {
      fail(`keystore is NOT the release key\n  expected ${expected}\n  actual   ${actual}`);
    }
    console.log(`keystore OK: ${props.storeFile} (${props.keyAlias}) ${actual}`);
  } else if (command === 'artifact') {
    if (!target) fail('usage: node scripts/signing.mjs artifact <apk|aab>');
    const actual = artifactFingerprint(resolve(target));
    const expected = pinnedFingerprint();
    if (actual !== expected) {
      fail(`artifact is NOT signed with the release key\n  expected ${expected}\n  actual   ${actual}`);
    }
    console.log(`artifact OK: ${actual}`);
  } else {
    console.error('usage: node scripts/signing.mjs keystore | artifact <apk|aab> | fingerprint');
    process.exit(2);
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
