import React, { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Slot, usePathname, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import Constants from 'expo-constants';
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
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { useWalletStore } from '@/store/walletStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { seedLedger } from '@/data/seedLedger';
import { Toast } from '@/components/ui';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { OfflineBanner } from '@/components/features/offline/OfflineBanner';
import { TermsUpdatedScreen } from '@/components/features/legal/TermsUpdatedScreen';
import { MaintenanceScreen, UpdateRequiredScreen } from '@/components/features/system';
import { DEV_TOOLS_ENABLED, LEGAL_VERSION } from '@/constants/config';
import { isBackendLive } from '@/services/backend/config';
import { syncBackendState } from '@/services/backend/sync';
import { syncUserStateFromServer } from '@/services/backend/userStateSync';
import { useAutoUpdatePrompt } from '@/hooks/useAppUpdate';
import { usePushRegistration } from '@/hooks/usePushRegistration';
import { useQueryNetworkSync } from '@/hooks/useQueryNetworkSync';
import { configService } from '@/services/configService';
import { installCrashHandlers } from '@/services/crashReporter';
import { createQueryClient } from '@/lib/queryClient';
import { compareVersions } from '@/utils/version';
import { demoDataAllowed } from '@/utils/releaseSafety';
import '../global.css';

const queryClient = createQueryClient();

// Chain the fatal-error handler before any screen renders so a startup crash is
// still reported (the ErrorBoundary only covers render errors below it).
installCrashHandlers();

function remoteGate(config: Awaited<ReturnType<typeof configService.fetchConfig>>): 'none' | 'maintenance' | 'update' {
  if (config.underMaintenance) return 'maintenance';
  const installed =
    Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? '1.0.0';
  return compareVersions(installed, config.minSupportedVersion) < 0
    ? 'update'
    : 'none';
}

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
  // `useSegments()` is a union of per-route tuples under typed routes, so
  // index access is not valid for every member. Normalise it to a plain list.
  const segments = useSegments() as string[];
  const pathname = usePathname();
  const router = useRouter();
  const isReady = fontsLoaded;
  const [gate, setGate] = useState<'none' | 'maintenance' | 'update'>('none');
  useAutoUpdatePrompt(isReady && hasHydrated && isAuthenticated);
  usePushRegistration();
  useQueryNetworkSync();

  const checkRemoteConfig = useCallback(async () => {
    try {
      const config = await configService.fetchConfig();
      setGate(remoteGate(config));
    } catch {
      // Never block the app because the optional config endpoint is down.
    }
  }, []);

  useEffect(() => {
    if (!isReady || !hasHydrated) return;
    let cancelled = false;
    configService
      .fetchConfig()
      .then((config) => {
        if (!cancelled) setGate(remoteGate(config));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isReady, hasHydrated]);

  useEffect(() => {
    void hydrateWallet();
  }, [hydrateWallet]);

  const storedDemoDataEnabled = useSettingsStore((s) => s.demoDataEnabled);
  const demoDataEnabled = demoDataAllowed(storedDemoDataEnabled, isBackendLive, __DEV__);
  useEffect(() => {
    if (!demoDataEnabled) return;
    const ledger = useLedgerStore.getState();
    if (ledger.records.length === 0) ledger.replace(seedLedger);
  }, [demoDataEnabled]);

  useEffect(() => {
    if (hasHydrated) resumeFromBackground();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        lockWalletFile();
      }
      if (state === 'background' || state === 'inactive') markBackgrounded();
      if (state === 'active') {
        resumeFromBackground();
        if (isBackendLive && isAuthenticated) {
          void Promise.all([
            syncBackendState(),
            syncUserStateFromServer(),
          ]).catch((error) => {
            console.warn('resume sync failed', error);
          });
        }
      }
    });
    return () => subscription.remove();
  }, [markBackgrounded, resumeFromBackground, hasHydrated, isAuthenticated, lockWalletFile]);

  // Live mode: hydrate the projection cache from the backend on cold start.
  useEffect(() => {
    if (!isBackendLive || !isAuthenticated || !hasHydrated) return;
    void Promise.all([syncBackendState(), syncUserStateFromServer()]).catch(
      (error) => {
        console.warn('cold-start sync failed', error);
      },
    );
  }, [isAuthenticated, hasHydrated]);

  useEffect(() => {
    if (!isReady || !hasHydrated) return;

    const top = segments[0];
    const inAuthGroup = top === '(auth)';
    const inOnboardingGroup = top === '(onboarding)';
    const isUiKit = top === 'ui-kit' && DEV_TOOLS_ENABLED;
    const isLegal = top === 'legal';
    // Public app-link targets must render before sign-in so an invite or proof
    // link shared in a chat does not silently land on the auth screen. The
    // short links redirect to these content routes, so they must be public too.
    const isPublicContent =
      top === 'proof' ||
      (top === 'funding' &&
        ['campaign', 'support', 'backers'].includes(segments[1] ?? ''));
    const isPublicLink =
      top === 'join' || top === 'c' || top === 'verify' || isPublicContent;
    const isSplash = pathname === '/';

    if (isUiKit || isSplash || isLegal || isPublicLink) return;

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

  if (gate === 'maintenance') {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <MaintenanceScreen onRetry={checkRemoteConfig} />
        </SafeAreaProvider>
      </ErrorBoundary>
    );
  }

  if (gate === 'update') {
    return (
      <ErrorBoundary>
        <SafeAreaProvider>
          <UpdateRequiredScreen />
        </SafeAreaProvider>
      </ErrorBoundary>
    );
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
