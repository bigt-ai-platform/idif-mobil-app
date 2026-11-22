/**
 * hooks/useNetworkStatus.ts
 * Real-time network connectivity hook using @react-native-community/netinfo.
 * Also provides an imperative assertOnline() guard for anchoring actions.
 */

import { useState, useEffect, useCallback } from 'react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { useToast } from '@/hooks/useToast';
import { useT } from '@/hooks/useT';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const toast = useToast();
  const { t } = useT();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      // isConnected is false when device has no connection
      setIsConnected(state.isConnected ?? true);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const assertOnline = useCallback((): boolean => {
    if (isConnected === false) {
      toast.show(
        t('offline.actionDisabled', "You're offline. Reconnect to record this."),
        'error'
      );
      return false;
    }
    return true;
  }, [isConnected, toast, t]);

  return {
    isConnected: isConnected ?? true,
    isOffline: isConnected === false,
    assertOnline,
  };
}
