#!/usr/bin/env node
/**
 * Android application-id guard for IDIF artifacts.
 *
 * The release must always declare `com.idif.app`. A package drift would install
 * a second app with empty data instead of upgrading the existing one.
 *
 *   node scripts/appid.mjs artifact <apk>
 *   node scripts/appid.mjs configured
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_JSON = join(ROOT, 'app.json');
const EXPECTED = 'com.idif.app';

export function configuredAppId(file = APP_JSON) {
  const config = JSON.parse(readFileSync(file, 'utf8'));
  const id = config?.expo?.android?.package;
  if (typeof id !== 'string' || !id) throw new Error(`${file}: missing expo.android.package`);
  return id;
}

export function parseAaptPackage(output) {
  const match = String(output).match(/^\s*package:\s+name='([^']+)'/m);
  return match ? match[1] : null;
}

function findAapt() {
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
    const dir = join(home, 'build-tools');
    if (!existsSync(dir)) continue;
    const versions = readdirSync(dir).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    for (const version of versions.reverse()) {
      for (const name of ['aapt', 'aapt.exe']) {
        const candidate = join(dir, version, name);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

function artifactPackage(file) {
  if (!existsSync(file)) throw new Error(`artifact not found: ${file}`);
  const aapt = findAapt();
  if (!aapt) throw new Error('aapt not found (set ANDROID_HOME)');
  const output = execFileSync(aapt, ['dump', 'badging', file], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 16 * 1024 * 1024,
  });
  const id = parseAaptPackage(output);
  if (!id) throw new Error(`no package id in ${file}`);
  return id;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, target] = process.argv.slice(2);
  try {
    if (command === 'configured') {
      console.log(configuredAppId());
    } else if (command === 'artifact') {
      if (!target) throw new Error('usage: node scripts/appid.mjs artifact <apk>');
      const expected = configuredAppId();
      const actual = artifactPackage(resolve(target));
      if (actual !== expected) {
        console.error(`appid: ${target} declares ${actual}, expected ${expected}`);
        process.exit(1);
      }
      console.log(`package OK: ${actual}`);
    } else {
      console.error('usage: node scripts/appid.mjs artifact <apk> | configured');
      process.exit(2);
    }
  } catch (error) {
    console.error(`appid: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

export { EXPECTED };
