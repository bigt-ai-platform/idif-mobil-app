import { T } from '@/components/ui/T';
import React from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { WelcomeHero } from '@/components/features/onboarding';
import { useAuthStore } from '@/store/authStore';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setHasSeenOnboarding = useAuthStore((state) => state.setHasSeenOnboarding);

  function continueTo(route: '/(auth)/register' | '/(auth)/sign-in') {
    setHasSeenOnboarding(true);
    router.push(route);
  }

  return (
    <View className="flex-1 bg-background">
      <WelcomeHero />

      <View
        className="flex-1 px-6 pt-10"
        style={{ paddingBottom: Math.max(insets.bottom + 24, 32) }}
      >
        <View className="flex-1 items-center" style={{ gap: 8 }}>
          <Text
            className="text-display text-text text-center"
            style={{ fontFamily: 'PlusJakartaSans_600SemiBold' }}
          ><T k="auto.42a582e87b">{"Welcome to IDIF"}</T></Text>
          <Text
            className="text-body text-muted text-center"
            style={{ maxWidth: 300, lineHeight: 22 }}
          ><T k="auto.278e41b0a0">{"Register your ideas, collaborate with others, and raise funding — all from one place."}</T></Text>
        </View>

        <View style={{ gap: 12, width: '100%' }}>
          <Button
            label="Create account"
            onPress={() => continueTo('/(auth)/register')}
            fullWidth
            size="lg"
          />
          <Button
            label="Sign in"
            onPress={() => continueTo('/(auth)/sign-in')}
            variant="secondary"
            fullWidth
            size="lg"
          />
        </View>
      </View>
    </View>
  );
}
