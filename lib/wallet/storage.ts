/**
 * Encrypted-at-rest storage for the wallet file.
 *
 * A PQ wallet file is ~15 KB (ML-DSA public/private material), which is larger
 * than Android's SecureStore limit. Instead:
 *  - a random 32-byte device key is kept in SecureStore (Keystore/Keychain);
 *  - the wallet JSON is sealed with XChaCha20-Poly1305 and stored in
 *    AsyncStorage.
 *
 * If the user sets a wallet password, the wallet JSON is first scrypt-encrypted
 * (see services/walletFileService.ts) and this device-key layer is applied on
 * top. The password is never stored; web requires it because there is no
 * native keystore/credential gate.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';

import { bytesToHex, hexToBytes } from '@/services/backend/did';

const WALLET_CIPHERTEXT_KEY = 'idif_wallet_file_v1';
const WALLET_PUBLIC_KEY = 'idif_wallet_public_v1';
const DEVICE_KEY = 'idif_wallet_storage_key';
const web = Platform.OS === 'web';

interface SealedWallet {
  v: 1;
  nonce: string;
  data: string;
}

export interface WalletPublicInfo {
  address: string;
  keyCount: number;
  /** True when the stored wallet JSON is scrypt password-protected. */
  passwordProtected?: boolean;
}

async function readDeviceKeyHex(): Promise<string | null> {
  if (web) return AsyncStorage.getItem(DEVICE_KEY);
  return SecureStore.getItemAsync(DEVICE_KEY);
}

async function writeDeviceKeyHex(value: string): Promise<void> {
  if (web) {
    await AsyncStorage.setItem(DEVICE_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(DEVICE_KEY, value);
}

/**
 * SecureStore goes through Android Keystore/iOS Keychain on every call, which
 * is slow enough to notice on each wallet read/write. The key is immutable for
 * the lifetime of a wallet, so keep it in memory after the first read.
 */
let deviceKeyCache: Uint8Array | null = null;

async function getDeviceKey(): Promise<Uint8Array> {
  if (deviceKeyCache) return deviceKeyCache;
  const existing = await readDeviceKeyHex();
  if (existing) {
    deviceKeyCache = hexToBytes(existing);
    return deviceKeyCache;
  }
  const key = Crypto.getRandomBytes(32);
  await writeDeviceKeyHex(bytesToHex(key));
  deviceKeyCache = key;
  return key;
}

/** True when encrypted wallet bytes exist; does not decrypt or prompt. */
export async function hasWalletContent(): Promise<boolean> {
  return (await AsyncStorage.getItem(WALLET_CIPHERTEXT_KEY)) !== null;
}

export async function readWalletContent(): Promise<string | null> {
  const raw = await AsyncStorage.getItem(WALLET_CIPHERTEXT_KEY);
  if (!raw) return null;
  const sealed = JSON.parse(raw) as SealedWallet;
  const key = await getDeviceKey();
  const plain = xchacha20poly1305(key, hexToBytes(sealed.nonce)).decrypt(
    hexToBytes(sealed.data),
  );
  return new TextDecoder().decode(plain);
}

/** Non-secret address/count for the locked wallet card; never decrypts keys. */
export async function readWalletPublicInfo(): Promise<WalletPublicInfo | null> {
  const raw = await AsyncStorage.getItem(WALLET_PUBLIC_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WalletPublicInfo>;
    if (typeof parsed.address !== 'string' || !parsed.address) return null;
    return {
      address: parsed.address,
      keyCount: typeof parsed.keyCount === 'number' ? parsed.keyCount : 1,
      passwordProtected: parsed.passwordProtected === true,
    };
  } catch {
    return null;
  }
}

export async function writeWalletContent(content: string): Promise<void> {
  const key = await getDeviceKey();
  const nonce = Crypto.getRandomBytes(24);
  const data = xchacha20poly1305(key, nonce).encrypt(new TextEncoder().encode(content));
  const sealed: SealedWallet = {
    v: 1,
    nonce: bytesToHex(nonce),
    data: bytesToHex(data),
  };
  await AsyncStorage.setItem(WALLET_CIPHERTEXT_KEY, JSON.stringify(sealed));
}

export async function writeWalletPublicInfo(info: WalletPublicInfo): Promise<void> {
  await AsyncStorage.setItem(WALLET_PUBLIC_KEY, JSON.stringify(info));
}

export async function deleteWalletContent(): Promise<void> {
  deviceKeyCache = null;
  await AsyncStorage.multiRemove([WALLET_CIPHERTEXT_KEY, WALLET_PUBLIC_KEY]);
  if (web) {
    await AsyncStorage.removeItem(DEVICE_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(DEVICE_KEY);
}
