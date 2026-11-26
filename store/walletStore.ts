/**
 * Full wallet-file state.
 *
 * The wallet file (one or more PQ / EC keys) is persisted as plain JSON in the
 * Keystore-backed secure store. It is only parsed into memory after the device
 * credential (PIN / fingerprint / face) succeeds; there is no wallet/master
 * password anywhere in this app.
 */
import { create } from 'zustand';
import * as LocalAuthentication from 'expo-local-authentication';

import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  deleteWalletContent,
  readWalletContent,
  readWalletPublicInfo,
  writeWalletContent,
  writeWalletPublicInfo,
} from '@/lib/wallet/storage';
import {
  addKeyToWallet,
  createEcWallet,
  createPqWallet,
  createWallet as createDualKeyWallet,
  importEcPrivateKey,
  importPrivateKey,
  loadPlainWalletSync,
  serializeWalletFile,
  type WalletFile,
} from '@/services/walletFileService';

/** Ask for the OS credential (PIN / fingerprint / face). */
export async function authenticateDevice(reason: string): Promise<boolean> {
  if (!useSettingsStore.getState().smartIdEnabled) return true;

  const [hasHardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  // No credential configured on this device: do not lock the user out.
  if (!hasHardware || !enrolled) return true;

  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: 'Cancel',
    disableDeviceFallback: false,
  });
  return result.success;
}

interface WalletState {
  hydrated: boolean;
  hasWallet: boolean;
  address: string | null;
  keyCount: number;
  isUnlocked: boolean;
  wallet: WalletFile | null;
  busy: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  unlock: (reason?: string) => Promise<boolean>;
  lock: () => void;
  createNew: () => Promise<void>;
  importKey: (kind: 'PQ' | 'EC', input: string) => Promise<void>;
  loadFromContent: (content: string) => Promise<void>;
  exportContent: () => Promise<string>;
  addMissingKey: (role: 'ethereum' | 'bigtangle') => Promise<void>;
  remove: () => Promise<void>;
  clearError: () => void;
}

function syncAuthLock(unlocked: boolean) {
  const auth = useAuthStore.getState();
  if (unlocked) auth.unlockWallet();
  else auth.lockWallet();
}

function applyWallet(file: WalletFile) {
  return {
    hasWallet: true,
    address: file.wallet.address,
    keyCount: file.keys?.length ?? 1,
    isUnlocked: true,
    wallet: file,
    error: null,
  };
}

async function persistWallet(file: WalletFile, rawContent?: string): Promise<void> {
  await writeWalletContent(rawContent ?? serializeWalletFile(file));
  await writeWalletPublicInfo({
    address: file.wallet.address,
    keyCount: file.keys?.length ?? 1,
  });
}

export const useWalletStore = create<WalletState>()((set, get) => ({
  hydrated: false,
  hasWallet: false,
  address: null,
  keyCount: 0,
  isUnlocked: false,
  wallet: null,
  busy: false,
  error: null,

  hydrate: async () => {
    try {
      const info = await readWalletPublicInfo();
      set({
        hydrated: true,
        hasWallet: !!info,
        address: info?.address ?? null,
        keyCount: info?.keyCount ?? 0,
        isUnlocked: false,
        wallet: null,
      });
      syncAuthLock(false);
    } catch {
      set({ hydrated: true, hasWallet: false, address: null, keyCount: 0 });
    }
  },

  unlock: async (reason = 'Unlock your IDIF wallet') => {
    if (get().busy) return get().isUnlocked;
    set({ busy: true, error: null });
    try {
      const content = await readWalletContent();
      if (!content) {
        set({ hasWallet: false, address: null, keyCount: 0, busy: false });
        return false;
      }
      const approved = await authenticateDevice(reason);
      if (!approved) {
        set({ busy: false });
        return false;
      }
      const file = loadPlainWalletSync(content);
      set({ ...applyWallet(file), busy: false });
      syncAuthLock(true);
      return true;
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to unlock the wallet.' });
      return false;
    }
  },

  lock: () => {
    set({ isUnlocked: false, wallet: null });
    syncAuthLock(false);
  },

  createNew: async () => {
    if (get().hasWallet) return;
    set({ busy: true, error: null });
    try {
      const file = await createDualKeyWallet();
      await persistWallet(file);
      set({ ...applyWallet(file), busy: false });
      syncAuthLock(true);
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to create a wallet.' });
    }
  },

  importKey: async (kind, input) => {
    if (get().hasWallet && !get().wallet) {
      set({ error: 'Unlock the wallet before importing a key.' });
      return;
    }
    set({ busy: true, error: null });
    try {
      const imported = kind === 'EC' ? importEcPrivateKey(input) : importPrivateKey(input);
      const current = get().wallet;
      const file = current ? addKeyToWallet(current, imported.wallet) : imported;
      await persistWallet(file);
      set({ ...applyWallet(file), busy: false });
      syncAuthLock(true);
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to import that private key.' });
    }
  },

  loadFromContent: async (content) => {
    set({ busy: true, error: null });
    try {
      const file = loadPlainWalletSync(content);
      await persistWallet(file, content);
      set({ ...applyWallet(file), busy: false });
      syncAuthLock(true);
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to load that wallet file.' });
    }
  },

  exportContent: async () => {
    const file = get().wallet;
    if (file) return serializeWalletFile(file);
    const content = await readWalletContent();
    if (!content) throw new Error('There is no wallet on this device.');
    return content;
  },

  addMissingKey: async (role) => {
    const file = get().wallet;
    if (!file) throw new Error('Unlock the wallet first.');
    const extra = role === 'ethereum' ? createEcWallet().wallet : createPqWallet().wallet;
    const next = addKeyToWallet(file, extra);
    await persistWallet(next);
    set({ ...applyWallet(next) });
  },

  remove: async () => {
    await deleteWalletContent();
    set({
      hasWallet: false,
      address: null,
      keyCount: 0,
      isUnlocked: false,
      wallet: null,
      error: null,
    });
    syncAuthLock(false);
  },

  clearError: () => set({ error: null }),
}));
