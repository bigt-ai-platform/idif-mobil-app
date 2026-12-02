/**
 * Native push registration.
 *
 * Web builds and Expo Go do not obtain remote push tokens; the hook is a no-op
 * there. A development/release build with FCM/APNs credentials calls the IDIF
 * backend once per signed-in identity and again whenever the token rotates.
 * Notification taps are routed to the screen named in the payload.
 */
import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import type { NotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import { registerPushToken } from '@/services/pushService';
import i18n from '@/i18n';

function targetFromData(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const route = (data as Record<string, unknown>).route;
  if (typeof route === 'string' && route.startsWith('/')) return route;
  const campaignId = (data as Record<string, unknown>).campaignId;
  if (typeof campaignId === 'string' && campaignId) {
    return `/funding/campaign/${encodeURIComponent(campaignId)}`;
  }
  const projectId = (data as Record<string, unknown>).projectId;
  if (typeof projectId === 'string' && projectId) {
    return `/(tabs)/projects/${encodeURIComponent(projectId)}`;
  }
  return null;
}

export function usePushRegistration(): void {
  const activeDid = useAuthStore((s) => s.activeDid);
  const router = useRouter();
  const promptDismissed = useSettingsStore((s) => s.pushPromptDismissed);
  const setPromptDismissed = useSettingsStore((s) => s.setPushPromptDismissed);

  // Route a tap, including the launch tap that arrives before the listener is
  // attached (cold start).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    let subscription: { remove: () => void } | null = null;
    (async () => {
      const Notifications = await import('expo-notifications');
      const navigate = (response: NotificationResponse | null) => {
        if (!response || cancelled) return;
        const target = targetFromData(response.notification.request.content.data);
        if (target) router.push(target as never);
      };
      subscription = Notifications.addNotificationResponseReceivedListener(navigate);
      const last = await Notifications.getLastNotificationResponseAsync();
      navigate(last);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [router]);

  useEffect(() => {
    if (Platform.OS === 'web' || !activeDid) return;
    let cancelled = false;
    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
        });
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
        if (
          !granted &&
          current.canAskAgain !== false &&
          !promptDismissed
        ) {
          // Explain why before showing the system prompt. "Not now" is saved so
          // a launch does not re-ask; a permanently denied permission is not
          // retried either.
          granted = await new Promise<boolean>((resolve) => {
            Alert.alert(
              i18n.t('push.title', 'Notifications'),
              i18n.t(
                'push.body',
                'IDIF sends alerts when a record is confirmed, a campaign is funded, or a collaborator invites you. You can change this later in Settings.',
              ),
              [
                {
                  text: i18n.t('push.notNow', 'Not now'),
                  style: 'cancel',
                  onPress: () => {
                    setPromptDismissed(true);
                    resolve(false);
                  },
                },
                {
                  text: i18n.t('push.enable', 'Enable'),
                  onPress: () => {
                    Notifications.requestPermissionsAsync()
                      .then((requested) => {
                        resolve(
                          requested.granted ||
                            requested.ios?.status ===
                              Notifications.IosAuthorizationStatus.PROVISIONAL,
                        );
                      })
                      .catch(() => resolve(false));
                  },
                },
              ],
              {
                cancelable: true,
                onDismiss: () => {
                  setPromptDismissed(true);
                  resolve(false);
                },
              },
            );
          });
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
  }, [activeDid, promptDismissed, setPromptDismissed]);
}
