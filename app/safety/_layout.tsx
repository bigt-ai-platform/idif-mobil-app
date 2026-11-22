import { Stack } from 'expo-router';

export default function SafetyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="blocked" />
      <Stack.Screen name="moderation-dev" />
    </Stack>
  );
}
