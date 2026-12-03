import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useT } from '@/hooks/useT';
import { UPDATER_ENABLED } from '@/constants/config';
import {
  checkForUpdate,
  downloadAndInstall,
  getCurrentVersion,
  type CurrentVersion,
  type UpdateCheck,
} from '@/services/updaterService';
import type { OtaManifest } from '@/lib/ota';

export interface AppUpdateState {
  current: CurrentVersion;
  checking: boolean;
  installing: boolean;
  /** Download progress 0..1 while installing, otherwise null. */
  progress: number | null;
  lastCheck: UpdateCheck | null;
  check: (manual?: boolean) => Promise<void>;
  install: (manifest: OtaManifest) => Promise<void>;
}

export function useAppUpdate(): AppUpdateState {
  const { t } = useT();
  const [current, setCurrent] = useState<CurrentVersion>(() => getCurrentVersion());
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [lastCheck, setLastCheck] = useState<UpdateCheck | null>(null);

  const install = useCallback(
    async (manifest: OtaManifest) => {
      setInstalling(true);
      setProgress(0);
      try {
        await downloadAndInstall(manifest, setProgress);
      } catch (error) {
        Alert.alert(
          t('updates.failed', 'Update failed'),
          error instanceof Error ? error.message : t('updates.failedDetail', 'Could not install the update.'),
        );
      } finally {
        setInstalling(false);
        setProgress(null);
      }
    },
    [t],
  );

  const check = useCallback(
    async (manual = true) => {
      if (checking || installing) return;
      setChecking(true);
      const result = await checkForUpdate();
      setLastCheck(result);
      setCurrent(result.current);
      setChecking(false);
      if (!manual) {
        if (result.status === 'available') {
          Alert.alert(
            t('updates.availableTitle', 'Update available'),
            t('updates.availableBody', 'Version {{version}} is available. Install it now?', {
              version: result.manifest.versionName,
            }),
            [
              { text: t('updates.later', 'Later'), style: 'cancel' },
              {
                text: t('updates.install', 'Install'),
                onPress: () => void install(result.manifest),
              },
            ],
          );
        }
        return;
      }

      if (result.status === 'available') {
        const notes = result.manifest.notes ? `\n\n${result.manifest.notes}` : '';
        Alert.alert(
          t('updates.availableTitle', 'Update available'),
          t('updates.availableBody', 'Version {{version}} is available. Install it now?', {
            version: result.manifest.versionName,
          }) + notes,
          [
            { text: t('updates.later', 'Later'), style: 'cancel' },
            {
              text: t('updates.install', 'Install'),
              onPress: () => void install(result.manifest),
            },
          ],
        );
      } else if (result.status === 'up-to-date') {
        Alert.alert(
          t('updates.title', 'App updates'),
          t('updates.upToDate', 'You are on the latest version.'),
        );
      } else {
        Alert.alert(
          t('updates.title', 'App updates'),
          t('updates.unavailable', 'Update check unavailable.') + `\n\n${result.reason}`,
        );
      }
    },
    [checking, installing, install, t],
  );

  return { current, checking, installing, progress, lastCheck, check, install };
}

/** Silent check after first paint; prompts only when a newer APK exists. */
export function useAutoUpdatePrompt(enabled: boolean): void {
  const { check } = useAppUpdate();
  const started = useRef(false);

  useEffect(() => {
    if (!enabled || !UPDATER_ENABLED || started.current || Platform.OS !== 'android') return;
    // Dev builds point at a dev Metro bundle and must not nag about APKs.
    if (__DEV__ && process.env.EXPO_PUBLIC_UPDATE_CHECK !== '1') return;
    started.current = true;
    const timer = setTimeout(() => void check(false), 5000);
    return () => clearTimeout(timer);
  }, [enabled, check]);
}
