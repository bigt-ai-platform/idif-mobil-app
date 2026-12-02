import { Linking } from 'react-native';
import { mockDelay } from '@/services/mockDelay';
import { useSettingsStore } from '@/store/settingsStore';
import { DEFAULT_PAYMENT_CHAIN_ID } from '@/constants/chains';
import { buildPaymentRequestLink, tokenIdFor } from '@/lib/paymentRequest';
import { isBackendLive } from '@/services/backend/config';
import { canSimulateWalletHandoff } from '@/utils/releaseSafety';

export interface WalletPayment {
  address: string;
  token: string;
  amount: number;
  memo: string;
  /** Destination chain: L1 order-match (default) or `0` for L0 settlement. */
  chainId?: string;
}

export type WalletHandoff =
  | { opened: true }
  | { opened: false; simulated: true; txRef: string; payment: WalletPayment }
  | { opened: false; simulated?: false; reason: 'no-wallet'; payment: WalletPayment };

export const walletService = {
  async openWallet(payment: WalletPayment): Promise<WalletHandoff> {
    if (!isBackendLive) await mockDelay(null, 150, 300);
    if (useSettingsStore.getState().simulateFailure) throw new Error('Wallet handoff failed.');
    const request: WalletPayment = {
      ...payment,
      token: tokenIdFor(payment.token),
      chainId: payment.chainId ?? DEFAULT_PAYMENT_CHAIN_ID,
    };
    const canSimulate = canSimulateWalletHandoff(isBackendLive, __DEV__);

    // Developer builds can exercise the rest of the flow without a wallet app.
    if (canSimulate && __DEV__) {
      return {
        opened: false,
        simulated: true,
        txRef: `SIM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        payment: request,
      };
    }

    const url = buildPaymentRequestLink({
      address: payment.address,
      amount: payment.amount,
      token: payment.token,
      memo: payment.memo,
      chainId: request.chainId,
    });
    try {
      await Linking.openURL(url);
      return { opened: true };
    } catch {
      // A release build must never invent a payment reference.
      if (canSimulate) {
        return {
          opened: false,
          simulated: true,
          txRef: `SIM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          payment: request,
        };
      }
      return { opened: false, reason: 'no-wallet', payment: request };
    }
  },
};
