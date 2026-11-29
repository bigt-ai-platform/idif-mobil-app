/**
 * Device-credential gate for sensitive operations (unlocking the wallet file,
 * reusing an existing signing key, starting a session on a device that already
 * holds an identity).
 */
import * as LocalAuthentication from 'expo-local-authentication';
import { useSettingsStore } from '@/store/settingsStore';

/** Ask for the OS credential (PIN / fingerprint / face). */
export async function authenticateDevice(reason: string): Promise<boolean> {
  // Deterministic native E2E: CI devices usually have a lock screen that would
  // block the OS prompt. Production builds reject EXPO_PUBLIC_E2E=1 at config
  // time (app.config.js, scripts/release-check.ts).
  if (process.env.EXPO_PUBLIC_E2E === '1') return true;

  if (!useSettingsStore.getState().smartIdEnabled) return true;

  // Fall back to the device PIN/pattern when biometrics are absent. Only a
  // device with no secure lock screen may skip the prompt.
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  if (level === LocalAuthentication.SecurityLevel.NONE) return true;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success;
}
