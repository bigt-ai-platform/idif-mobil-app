/**
 * Full wallet-file state.
 *
 * The wallet file (one or more PQ / EC keys) is persisted as JSON in app
 * storage. A random device key seals it at rest; an optional user password
 * additionally scrypt-encrypts the wallet JSON itself, matching ../wallet.
 * Without a password on native, the device credential (PIN / fingerprint /
 * face) is the unlock gate. The web build requires a password because it has
 * no native keystore/credential gate.
 */
import { Platform } from 'react-native';
import { create } from 'zustand';

import { useAuthStore } from '@/store/authStore';
import { authenticateDevice } from '@/services/deviceAuth';
import {
  deleteWalletContent,
  hasWalletContent,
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
  decryptWalletFile,
  encryptWalletFile,
  importEcPrivateKey,
  importPrivateKey,
  isPasswordProtectedWallet,
  loadPlainWalletSync,
  serializeWalletFile,
  type WalletFile,
} from '@/services/walletFileService';

interface WalletState {
  hydrated: boolean;
  hasWallet: boolean;
  address: string | null;
  keyCount: number;
  passwordProtected: boolean;
  isUnlocked: boolean;
  wallet: WalletFile | null;
  /** Kept in memory only while unlocked, for re-encrypting exports/keys. */
  password: string | null;
  /**
   * The password-protected wallet JSON as last written. Exporting reuses it
   * instead of running scrypt again (which takes seconds on a phone).
   */
  encryptedContent: string | null;
  busy: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  unlock: (reason?: string, password?: string) => Promise<boolean>;
  lock: () => void;
  createNew: (password?: string) => Promise<void>;
  importKey: (kind: 'PQ' | 'EC', input: string) => Promise<void>;
  loadFromContent: (content: string, password?: string) => Promise<void>;
  exportContent: () => Promise<string>;
  setPassword: (password: string) => Promise<void>;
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

async function persistWallet(
  file: WalletFile,
  rawContent?: string,
  passwordProtected = false,
): Promise<void> {
  await Promise.all([
    writeWalletContent(rawContent ?? serializeWalletFile(file)),
    writeWalletPublicInfo({
      address: file.wallet.address,
      keyCount: file.keys?.length ?? 1,
      passwordProtected,
    }),
  ]);
}

export const useWalletStore = create<WalletState>()((set, get) => ({
  hydrated: false,
  hasWallet: false,
  address: null,
  keyCount: 0,
  passwordProtected: false,
  isUnlocked: false,
  wallet: null,
  password: null,
  encryptedContent: null,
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
        passwordProtected: info?.passwordProtected === true,
        isUnlocked: false,
        wallet: null,
        password: null,
        encryptedContent: null,
      });
      syncAuthLock(false);
    } catch {
      set({
        hydrated: true,
        hasWallet: false,
        address: null,
        keyCount: 0,
        passwordProtected: false,
        password: null,
        encryptedContent: null,
      });
    }
  },

  unlock: async (reason = 'Unlock your IDIF wallet', password) => {
    if (get().busy) return get().isUnlocked;
    set({ busy: true, error: null });
    try {
      if (!(await hasWalletContent())) {
        set({ hasWallet: false, address: null, keyCount: 0, busy: false });
        return false;
      }

      // The device credential must be checked *before* the device-key layer is
      // used to decrypt the wallet JSON. Reading the content first would put
      // the plaintext wallet in memory without any user approval.
      if (get().passwordProtected) {
        if (!password) {
          set({ busy: false, error: 'Enter the wallet password to unlock.' });
          return false;
        }
        const content = await readWalletContent();
        if (!content) {
          set({ hasWallet: false, address: null, keyCount: 0, busy: false });
          return false;
        }
        const file = await decryptWalletFile(content, password);
        set({
          ...applyWallet(file),
          passwordProtected: true,
          password,
          encryptedContent: content,
          busy: false,
        });
        syncAuthLock(true);
        return true;
      }

      const approved = await authenticateDevice(reason);
      if (!approved) {
        set({ busy: false });
        return false;
      }

      const content = await readWalletContent();
      if (!content) {
        set({ hasWallet: false, address: null, keyCount: 0, busy: false });
        return false;
      }
      if (isPasswordProtectedWallet(content)) {
        // The public info was stale (for example after importing a legacy
        // password-protected file). Do not parse it as a plain wallet.
        set({
          busy: false,
          passwordProtected: true,
          error: 'This wallet is password-protected. Enter its password.',
        });
        return false;
      }
      const file = loadPlainWalletSync(content);
      set({
        ...applyWallet(file),
        passwordProtected: false,
        password: null,
        encryptedContent: null,
        busy: false,
      });
      syncAuthLock(true);
      return true;
    } catch (e) {
      set({
        busy: false,
        error:
          e instanceof Error
            ? e.message
            : 'Unable to unlock the wallet. Check the password and try again.',
      });
      return false;
    }
  },

  lock: () => {
    set({ isUnlocked: false, wallet: null, password: null });
    syncAuthLock(false);
  },

  createNew: async (password) => {
    if (get().hasWallet) return;
    const web = Platform.OS === 'web';
    if (password) {
      if (password.length < 6) {
        set({ error: 'Use a wallet password with at least 6 characters.' });
        return;
      }
    } else if (web) {
      set({ error: 'A wallet password is required on web.' });
      return;
    }

    set({ busy: true, error: null });
    try {
      const file = await createDualKeyWallet();
      const protectedWallet = !!password;
      const raw = password
        ? await encryptWalletFile(file, password)
        : serializeWalletFile(file);
      await persistWallet(file, raw, protectedWallet);
      set({
        ...applyWallet(file),
        passwordProtected: protectedWallet,
        password: password ?? null,
        encryptedContent: protectedWallet ? raw : null,
        busy: false,
      });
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
      const password = get().password;
      const raw = password ? await encryptWalletFile(file, password) : serializeWalletFile(file);
      await persistWallet(file, raw, !!password);
      set({
        ...applyWallet(file),
        passwordProtected: !!password,
        password,
        encryptedContent: password ? raw : null,
        busy: false,
      });
      syncAuthLock(true);
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to import that private key.' });
    }
  },

  loadFromContent: async (content, password) => {
    const web = Platform.OS === 'web';
    const encrypted = isPasswordProtectedWallet(content);
    if ((encrypted || web) && !password) {
      set({
        busy: false,
        error: encrypted
          ? 'Enter the wallet file password.'
          : 'Set a wallet password before importing on web.',
      });
      return;
    }

    set({ busy: true, error: null });
    try {
      const file = encrypted
        ? await decryptWalletFile(content, password ?? '')
        : loadPlainWalletSync(content);
      const protect = encrypted || web || !!password;
      const raw = encrypted
        ? content
        : password
          ? await encryptWalletFile(file, password)
          : content;
      await persistWallet(file, raw, protect);
      set({
        ...applyWallet(file),
        passwordProtected: protect,
        password: password ?? null,
        encryptedContent: protect ? raw : null,
        busy: false,
      });
      syncAuthLock(true);
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to load that wallet file.' });
    }
  },

  exportContent: async () => {
    const file = get().wallet;
    const password = get().password;
    if (file) {
      if (!password) return serializeWalletFile(file);
      // Reuse the ciphertext written when the password was set. Re-running
      // scrypt here is what made "Export wallet file" feel stalled.
      const cached = get().encryptedContent;
      if (cached) return cached;
      const raw = await encryptWalletFile(file, password);
      set({ encryptedContent: raw });
      return raw;
    }
    const content = await readWalletContent();
    if (!content) throw new Error('There is no wallet on this device.');
    return content;
  },

  setPassword: async (password) => {
    const file = get().wallet;
    if (!file) {
      set({ error: 'Unlock the wallet before setting a password.' });
      return;
    }
    if (password.length < 6) {
      set({ error: 'Use a wallet password with at least 6 characters.' });
      return;
    }
    set({ busy: true, error: null });
    try {
      const raw = await encryptWalletFile(file, password);
      await persistWallet(file, raw, true);
      set({ passwordProtected: true, password, encryptedContent: raw, busy: false });
    } catch (e) {
      set({ busy: false, error: e instanceof Error ? e.message : 'Unable to set the wallet password.' });
    }
  },

  addMissingKey: async (role) => {
    const file = get().wallet;
    if (!file) throw new Error('Unlock the wallet first.');
    const extra = role === 'ethereum' ? createEcWallet().wallet : createPqWallet().wallet;
    const next = addKeyToWallet(file, extra);
    const password = get().password;
    const raw = password ? await encryptWalletFile(next, password) : serializeWalletFile(next);
    await persistWallet(next, raw, !!password);
    set({
      ...applyWallet(next),
      passwordProtected: !!password,
      password,
      encryptedContent: password ? raw : null,
    });
  },

  remove: async () => {
    await deleteWalletContent();
    set({
      hasWallet: false,
      address: null,
      keyCount: 0,
      passwordProtected: false,
      isUnlocked: false,
      wallet: null,
      password: null,
      encryptedContent: null,
      error: null,
    });
    syncAuthLock(false);
  },

  clearError: () => set({ error: null }),
}));
