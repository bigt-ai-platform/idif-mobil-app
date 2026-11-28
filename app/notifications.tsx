import { Redirect } from 'expo-router';

/**
 * Legacy `/notifications` deep link. The real screen is the projection-backed
 * notifications route under the profile tab.
 */
export default function NotificationsRedirect() {
  return <Redirect href="/(tabs)/profile/notifications" />;
}
