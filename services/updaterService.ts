/**
 * Android APK updater.
 *
 * Mirrors the wallet/dai release trains: fetch the channel manifest, compare
 * versionCode, download the signed APK, verify its MD5, then hand a content://
 * URI to the system package installer. Expo Go / iOS / web are no-ops.
 */
import { Platform } from 'react-native';
import * as Application from 'expo-application';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { UPDATER_ENABLED } from '@/constants/config';
import {
  APP_PACKAGE,
  isUpdateAvailable,
  manifestUrl,
  parseManifest,
  type OtaManifest,
} from '@/lib/ota';

export interface CurrentVersion {
  versionName: string;
  versionCode: number;
}

export type UpdateCheck =
  | {
      status: 'available';
      current: CurrentVersion;
      manifest: OtaManifest;
    }
  | {
      status: 'up-to-date';
      current: CurrentVersion;
      manifest: OtaManifest;
    }
  | {
      status: 'unavailable';
      current: CurrentVersion;
      reason: string;
    };

export function getCurrentVersion(): CurrentVersion {
  const versionCode = Number(Application.nativeBuildVersion ?? 0);
  return {
    versionName: Application.nativeApplicationVersion ?? '0.0.0',
    versionCode: Number.isFinite(versionCode) && versionCode > 0 ? versionCode : 0,
  };
}

/** Fetch the channel manifest and decide whether a newer APK exists. */
export async function checkForUpdate(channel?: string): Promise<UpdateCheck> {
  const current = getCurrentVersion();
  if (Platform.OS !== 'android') {
    return { status: 'unavailable', current, reason: 'Updates are only available in the Android APK build.' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${manifestUrl(channel)}?t=${Date.now()}`, {
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { status: 'unavailable', current, reason: `Manifest HTTP ${res.status}` };
    }
    const manifest = parseManifest(await res.json());
    if (!manifest) {
      return { status: 'unavailable', current, reason: 'Invalid update manifest.' };
    }
    return isUpdateAvailable(manifest, current.versionCode, APP_PACKAGE)
      ? { status: 'available', current, manifest }
      : { status: 'up-to-date', current, manifest };
  } catch (error) {
    return {
      status: 'unavailable',
      current,
      reason: error instanceof Error ? error.message : 'Could not reach the update server.',
    };
  } finally {
    clearTimeout(timer);
  }
}

function updateFilePath(versionCode: number): string {
  const dir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!dir) throw new Error('No writable directory for the update download.');
  return `${dir}idif-update-${versionCode}.apk`;
}

/**
 * A stalled CDN must not leave the UI on “Installing…” forever. A 61 MB APK
 * over a slow link can legitimately take a few minutes; anything beyond this
 * is treated as a failure and the user can retry.
 */
export const UPDATE_DOWNLOAD_TIMEOUT_MS = 5 * 60_000;

export type UpdateProgress = (fraction: number) => void;

/**
 * Download and install one update. The APK's own signature is verified by
 * Android at install time; the MD5 check catches a truncated/cached download.
 */
export async function downloadAndInstall(
  manifest: OtaManifest,
  onProgress?: UpdateProgress,
): Promise<void> {
  if (Platform.OS !== 'android') {
    throw new Error('APK installation is only available on Android.');
  }
  if (!UPDATER_ENABLED) {
    throw new Error('This build is distributed through Google Play and cannot install APKs.');
  }
  const fileUri = updateFilePath(manifest.versionCode);
  await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);

  const download = FileSystem.createDownloadResumable(
    manifest.url,
    fileUri,
    {
      // The release bucket is public-read; a cache-buster keeps CDNs honest.
      headers: { 'cache-control': 'no-cache' },
    },
    (progress) => {
      if (progress.totalBytesExpectedToWrite > 0) {
        onProgress?.(
          Math.min(1, progress.totalBytesWritten / progress.totalBytesExpectedToWrite),
        );
      }
    },
  );

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void download.cancelAsync().catch(() => undefined);
  }, UPDATE_DOWNLOAD_TIMEOUT_MS);

  let result: Awaited<ReturnType<typeof download.downloadAsync>>;
  try {
    result = await download.downloadAsync();
  } finally {
    clearTimeout(timer);
  }

  if (timedOut) {
    await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);
    throw new Error('Update download timed out. Try again on a stable connection.');
  }
  if (!result) {
    await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);
    throw new Error('Update download was cancelled.');
  }
  if (result.status !== 200) {
    await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);
    throw new Error(`Download failed (HTTP ${result.status}).`);
  }

  if (manifest.md5) {
    const info = await FileSystem.getInfoAsync(fileUri, { md5: true });
    const actual = (info as { md5?: string }).md5?.toLowerCase();
    if (!info.exists || actual !== manifest.md5.toLowerCase()) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(() => undefined);
      throw new Error('Downloaded update failed its checksum.');
    }
  }

  onProgress?.(1);
  const contentUri = await FileSystem.getContentUriAsync(fileUri);
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/vnd.android.package-archive',
      // FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK
      flags: 1 | 0x10000000,
    });
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Android could not start the installer: ${error.message}`
        : 'Android could not start the installer. Allow "Install unknown apps" for IDIF and retry.',
    );
  }
}
