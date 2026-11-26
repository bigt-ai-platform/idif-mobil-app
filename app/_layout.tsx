import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Slot, usePathname, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { Toast } from '@/components/ui';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { OfflineBanner } from '@/components/features/offline/OfflineBanner';
import { TermsUpdatedScreen } from '@/components/features/legal/TermsUpdatedScreen';
import { LEGAL_VERSION } from '@/constants/config';
import { isBackendLive } from '@/services/backend/config';
import { syncBackendState } from '@/services/backend/sync';
import { useAutoUpdatePrompt } from '@/hooks/useAppUpdate';
import '../global.css';

const queryClient = new QueryClient();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  const { isAuthenticated, hasSeenOnboarding, hasHydrated, consentVersion, signOut } = useAuthStore();
  const markBackgrounded = useAuthStore((s) => s.markBackgrounded);
  const resumeFromBackground = useAuthStore((s) => s.resumeFromBackground);
  const hydrateWallet = useWalletStore((s) => s.hydrate);
  const lockWalletFile = useWalletStore((s) => s.lock);
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  useAutoUpdatePrompt(isReady && hasHydrated && isAuthenticated);

  useEffect(() => {
    void hydrateWallet();
  }, [hydrateWallet]);

  useEffect(() => {
    if (hasHydrated) resumeFromBackground();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        lockWalletFile();
      }
      if (state === 'background' || state === 'inactive') markBackgrounded();
      if (state === 'active') {
        resumeFromBackground();
        if (isBackendLive && isAuthenticated) void syncBackendState().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [markBackgrounded, resumeFromBackground, hasHydrated, isAuthenticated, lockWalletFile]);

  // Live mode: hydrate the projection cache from the backend on cold start.
  useEffect(() => {
    if (!isBackendLive || !isAuthenticated || !hasHydrated) return;
    void syncBackendState().catch(() => undefined);
  }, [isAuthenticated, hasHydrated]);

  useEffect(() => {
    if (fontsLoaded) {
      setIsReady(true);
    }
  }, [fontsLoaded]);

  useEffect(() => {
    if (!isReady || !hasHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === '(onboarding)';
    const isUiKit = segments[0] === 'ui-kit';
    const isLegal = segments[0] === 'legal';
    const isSplash = pathname === '/';

    if (isUiKit || isSplash || isLegal) return;

    if (!isAuthenticated) {
      if (!hasSeenOnboarding && !inOnboardingGroup) {
        router.replace('/(onboarding)');
      } else if (hasSeenOnboarding && !inAuthGroup && !inOnboardingGroup) {
        router.replace('/(auth)/sign-in');
      }
    } else {
      // If authenticated and trying to access auth/onboarding or root, go to home
      if (inAuthGroup || inOnboardingGroup || !segments[0]) {
        router.replace('/(tabs)');
      }
    }
  }, [isReady, hasHydrated, isAuthenticated, hasSeenOnboarding, segments, pathname, router]);

  if (!fontsLoaded) {
    return null; // Or a splash screen view
  }

  if (isAuthenticated && (consentVersion || 0) < LEGAL_VERSION) {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <TermsUpdatedScreen
            onAccept={() => {}}
            onLogOut={signOut}
          />
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <BottomSheetModalProvider>
              <OfflineBanner />
              <Slot />
              <Toast />
            </BottomSheetModalProvider>
          </QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
