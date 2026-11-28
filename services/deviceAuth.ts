/**
 * Device-credential gate for sensitive operations (unlocking the wallet file,
 * reusing an existing signing key, starting a session on a device that already
 * holds an identity).
 */
import * as LocalAuthentication from 'expo-local-authentication';
import { useSettingsStore } from '@/store/settingsStore';

/** Ask for the OS credential (PIN / fingerprint / face). */
export async function authenticateDevice(reason: string): Promise<boolean> {
  if (!useSettingsStore.getState().smartIdEnabled) return true;

  const [hasHardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  // No credential configured on this device: do not lock the user out.
  if (!hasHardware || !enrolled) return true;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success;
}
