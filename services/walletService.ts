import { Linking } from 'react-native';
import { mockDelay } from '@/services/mockDelay';
import { mockTransactions } from '@/data/transactions';
import { currentUser } from '@/data/user';
import { useSettingsStore } from '@/store/settingsStore';
import { DEFAULT_PAYMENT_CHAIN_ID } from '@/constants/chains';
import { buildPaymentRequestLink, tokenIdFor } from '@/lib/paymentRequest';
import type { Transaction } from '@/types';
export interface WalletPayment {
  address: string;
  token: string;
  amount: number;
  memo: string;
  /** Destination chain: L1 order-match (default) or `0` for L0 settlement. */
  chainId?: string;
}
export type WalletHandoff = { opened: true } | { opened: false; simulated: true; txRef: string; payment: WalletPayment };
const transactions = [...mockTransactions];
export const walletService = {
  async getBalance(): Promise<number> { return mockDelay(currentUser.walletBalance, 300, 600); },
  async getTransactions(): Promise<Transaction[]> { return mockDelay([...transactions]); },
  async openWallet(payment: WalletPayment): Promise<WalletHandoff> {
    await mockDelay(null, 150, 300);
    if (useSettingsStore.getState().simulateFailure) throw new Error('Simulated wallet handoff failure.');
    const txRef = `SIM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const request: WalletPayment = {
      ...payment,
      token: tokenIdFor(payment.token),
      chainId: payment.chainId ?? DEFAULT_PAYMENT_CHAIN_ID,
    };
    if (__DEV__) return { opened: false, simulated: true, txRef, payment: request };
    const url = buildPaymentRequestLink({
      address: payment.address,
      amount: payment.amount,
      token: payment.token,
      memo: payment.memo,
      chainId: request.chainId,
    });
    try { await Linking.openURL(url); return { opened: true }; } catch { /* wallet not installed — use development handoff */ }
    return { opened: false, simulated: true, txRef, payment: request };
  },
};
