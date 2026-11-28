/**
 * hooks/useQueryNetworkSync.ts
 *
 * Wires NetInfo and AppState into TanStack Query so `refetchOnReconnect` and
 * `refetchOnWindowFocus` mean the right thing on a phone.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';

export function useQueryNetworkSync(): void {
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      onlineManager.setOnline(
        state.isConnected !== false && state.isInternetReachable !== false,
      );
    });
    focusManager.setFocused(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, []);
}
