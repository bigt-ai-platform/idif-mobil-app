/**
 * Native push registration.
 *
 * Web builds and Expo Go do not obtain remote push tokens; the hook is a no-op
 * there. A development/release build with FCM/APNs credentials calls the IDIF
 * backend once per signed-in identity and again whenever the token rotates.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAuthStore } from '@/store/authStore';
import { registerPushToken } from '@/services/pushService';

export function usePushRegistration(): void {
  const activeDid = useAuthStore((s) => s.activeDid);

  useEffect(() => {
    if (Platform.OS === 'web' || !activeDid) return;
    let cancelled = false;
    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'IDIF',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        }
        const current = await Notifications.getPermissionsAsync();
        let granted =
          current.granted ||
          current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
        if (!granted) {
          const requested = await Notifications.requestPermissionsAsync();
          granted =
            requested.granted ||
            requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
        }
        if (!granted || cancelled) return;

        const Constants = (await import('expo-constants')).default;
        const projectId =
          Constants.expoConfig?.extra?.eas?.projectId ??
          Constants.easConfig?.projectId;
        if (!projectId) return;
        const token = (
          await Notifications.getExpoPushTokenAsync({ projectId })
        ).data;
        const platform =
          Platform.OS === 'ios'
            ? 'ios'
            : Platform.OS === 'android'
              ? 'android'
              : 'unknown';
        if (!cancelled) await registerPushToken(token, platform);
      } catch {
        // Missing credentials, a denied permission, or an offline device must
        // never block the app.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDid]);
}
