import { Linking } from 'react-native';
import { mockDelay } from '@/services/mockDelay';
import { mockTransactions } from '@/data/transactions';
import { currentUser } from '@/data/user';
import { useSettingsStore } from '@/store/settingsStore';
import type { Transaction } from '@/types';
export interface WalletPayment { address: string; token: string; amount: number; memo: string; }
export type WalletHandoff = { opened: true } | { opened: false; simulated: true; txRef: string; payment: WalletPayment };
const transactions = [...mockTransactions];
export const walletService = {
  async getBalance(): Promise<number> { return mockDelay(currentUser.walletBalance, 300, 600); },
  async getTransactions(): Promise<Transaction[]> { return mockDelay([...transactions]); },
  async openWallet(payment: WalletPayment): Promise<WalletHandoff> {
    await mockDelay(null, 150, 300);
    if (useSettingsStore.getState().simulateFailure) throw new Error('Simulated wallet handoff failure.');
    const txRef = `SIM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    if (__DEV__) return { opened: false, simulated: true, txRef, payment };
    const url = `idifwallet://pay?address=${encodeURIComponent(payment.address)}&token=${encodeURIComponent(payment.token)}&amount=${payment.amount}&memo=${encodeURIComponent(payment.memo)}`;
    try { if (await Linking.canOpenURL(url)) { await Linking.openURL(url); return { opened: true }; } } catch { /* use development handoff */ }
    return { opened: false, simulated: true, txRef, payment };
  },
};
