/**
 * Wallet-file utilities (ported from ../wallet).
 *
 * A wallet file is plain JSON with one or more keys:
 *   { "keys": [{ address, pubkey, privateKey, keyType, network, role }] }
 *
 * A wallet can optionally be protected by a master password. The password
 * derives a scrypt key and the file becomes the same encrypted layout as
 * ../wallet ({ salt, iv, data, N, r, p }); this is what export/import use.
 * The at-rest copy in app storage is additionally sealed with the device key
 * (see lib/wallet/storage.ts). Without a password, access on native is gated
 * by the device credential only; the web build requires a password.
 */
import '@/lib/polyfills/crypto';

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import * as Crypto from 'expo-crypto';
import { cbc } from '@noble/ciphers/aes.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';

import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey';
import { ECKey } from 'bigt-ai-ts/dist/net/bigt-ai/core/ECKey';
import { Address } from 'bigt-ai-ts/dist/net/bigt-ai/core/Address';
import type { NetworkParameters } from 'bigt-ai-ts/dist/net/bigt-ai/params/NetworkParameters';
import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/utils/Utils';

import { serializePlainWallet, type PlainWalletKey } from '@/lib/wallet/plainWallet';
import { allKeys, withKey, type WalletKey, type WalletKeySet } from '@/lib/wallet/keys';

export type { WalletKey, WalletKeySet } from '@/lib/wallet/keys';

export interface SerializedWallet {
  keys: PlainWalletKey[];
  credentials?: unknown;
}

export type WalletFile = WalletKeySet;

const USE_TESTNET = process.env.EXPO_PUBLIC_WALLET_NETWORK === 'test';

/**
 * Minimal network params for address encoding. Importing the SDK's
 * MainNetParams pulls its network-message serializers, which depend on Node's
 * `zlib`; we only need the address headers.
 */
const MAINNET_PARAMS = {
  getAddressHeader: () => 0,
  getP2SHHeader: () => 5,
  getAcceptableAddressCodes: () => [0, 5],
  getId: () => 'org.bigt-ai.production',
};

const TESTNET_PARAMS = {
  getAddressHeader: () => 111,
  getP2SHHeader: () => 196,
  getAcceptableAddressCodes: () => [111, 196],
  getId: () => 'test',
};

function networkParams(): NetworkParameters {
  return (USE_TESTNET ? TESTNET_PARAMS : MAINNET_PARAMS) as unknown as NetworkParameters;
}

function networkName(): string {
  return USE_TESTNET ? 'Test' : 'Main';
}

function pqKeyAddress(pqKey: PQKey): string {
  return Address.fromP2PKH(networkParams(), pqKey.getPubKeyHash()).toBase58();
}

/** True for an unencrypted wallet JSON (`keys[]` and no `salt`/`data`). */
export function isPlainWalletJson(content: string): boolean {
  try {
    const root = JSON.parse(content);
    return !!root?.keys?.length && root.salt === undefined && root.data === undefined;
  } catch {
    return false;
  }
}

/** A single post-quantum key (BIGT-AI role). */
export function createPqWallet(): WalletFile {
  const pqKey = PQKey.createNew();
  const pq: WalletKey = {
    address: pqKeyAddress(pqKey),
    pubkey: Utils.HEX.encode(pqKey.getPrefixedPublicKeyBytes()),
    privateKey: pqKey.getPrivateKeyHex(),
    keyType: 'PQ',
    role: 'bigtangle',
  };
  return { wallet: pq, keys: [pq] };
}

/** A single secp256k1 key (Ethereum / EVM role). */
export function createEcWallet(): WalletFile {
  const ecKey = ECKey.createNew();
  const ec: WalletKey = {
    address: ecKey.toAddressString(networkParams()),
    pubkey: Utils.HEX.encode(ecKey.getPubKey()),
    privateKey: ecKey.getPrivateKeyAsHex(),
    keyType: 'EC',
    network: networkName(),
    role: 'ethereum',
  };
  return { wallet: ec, keys: [ec] };
}

/** New wallets are dual-key: PQ for BIGT-AI and EC for Ethereum. */
export async function createWallet(): Promise<WalletFile> {
  const pq = createPqWallet().wallet;
  const ec = createEcWallet().wallet;
  return { wallet: pq, keys: [pq, ec] };
}

/** Import a raw post-quantum private key. */
export function importPrivateKey(privateKeyInput: string): WalletFile {
  const cleanInput = privateKeyInput.trim().replace(/\s+/g, '');
  const raw = Utils.HEX.decode(cleanInput);
  const pqKey = PQKey.fromPrivateKey(raw);

  const wallet: WalletKey = {
    address: pqKeyAddress(pqKey),
    pubkey: pqKey.getPublicKeyAsHex(),
    privateKey: pqKey.getPrivateKeyHex(),
    keyType: 'PQ',
    role: 'bigtangle',
  };
  return { wallet, keys: [wallet] };
}

/** Import a raw 32-byte secp256k1 private key as an EC key. */
export function importEcPrivateKey(privateKeyInput: string): WalletFile {
  const hex = privateKeyInput.trim().replace(/^0x/i, '');
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error('EC private key must be 32 bytes of hex');
  }
  const ecKey = ECKey.fromPrivate(Utils.HEX.decode(hex), true);
  const wallet: WalletKey = {
    address: ecKey.toAddressString(networkParams()),
    pubkey: Utils.HEX.encode(ecKey.getPubKey()),
    privateKey: ecKey.getPrivateKeyAsHex(),
    keyType: 'EC',
    network: networkName(),
    role: 'ethereum',
  };
  return { wallet, keys: [wallet] };
}

/** Add (or replace) a key role in an existing wallet file. */
export function addKeyToWallet(file: WalletFile, key: WalletKey): WalletFile {
  return withKey(file, key) as WalletFile;
}

/** Serialize every key as plain wallet JSON (the file the user exports). */
export function serializeWalletFile(walletFile: WalletFile): string {
  const keys = allKeys(walletFile);
  return serializePlainWallet(
    keys.map((k) => ({
      address: k.address,
      pubkey: k.pubkey,
      privateKey: k.privateKey,
      keyType: k.keyType ?? 'PQ',
      network: k.network,
      role: k.role,
    })),
    walletFile.credentials,
  );
}

/** True for the scrypt password-protected file layout from ../wallet. */
export function isPasswordProtectedWallet(content: string): boolean {
  try {
    const root = JSON.parse(content) as {
      salt?: unknown;
      iv?: unknown;
      data?: unknown;
      N?: unknown;
      r?: unknown;
      p?: unknown;
    };
    return (
      typeof root.salt === 'string' &&
      typeof root.iv === 'string' &&
      typeof root.data === 'string' &&
      typeof root.N === 'number' &&
      typeof root.r === 'number' &&
      typeof root.p === 'number'
    );
  } catch {
    return false;
  }
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEY_LEN = 32;
const SCRYPT_SALT_LEN = 8;
const AES_IV_LEN = 16;

async function passwordKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  return scryptAsync(new TextEncoder().encode(password), salt, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    dkLen: SCRYPT_KEY_LEN,
  });
}

/** Encrypt a wallet file with a master password (scrypt + AES-CBC). */
export async function encryptWalletFile(
  walletFile: WalletFile,
  password: string,
): Promise<string> {
  if (!password) throw new Error('Wallet password is required.');
  const raw = serializeWalletFile(walletFile);
  const salt = Crypto.getRandomBytes(SCRYPT_SALT_LEN);
  const iv = Crypto.getRandomBytes(AES_IV_LEN);
  const key = await passwordKey(password, salt);
  const data = cbc(key, iv).encrypt(new TextEncoder().encode(raw));
  return JSON.stringify(
    {
      salt: Utils.HEX.encode(salt),
      iv: Utils.HEX.encode(iv),
      data: Utils.HEX.encode(data),
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    },
    null,
    2,
  );
}

/** Decrypt a password-protected wallet file. */
export async function decryptWalletFile(
  content: string,
  password: string,
): Promise<WalletFile> {
  if (!password) throw new Error('Wallet password is required.');
  const encrypted = JSON.parse(content) as {
    salt: string;
    iv: string;
    data: string;
    N: number;
    r: number;
    p: number;
  };
  const salt = Utils.HEX.decode(encrypted.salt);
  const key = await scryptAsync(new TextEncoder().encode(password), salt, {
    N: encrypted.N,
    r: encrypted.r,
    p: encrypted.p,
    dkLen: SCRYPT_KEY_LEN,
  });
  const plain = cbc(key, Utils.HEX.decode(encrypted.iv)).decrypt(
    Utils.HEX.decode(encrypted.data),
  );
  return loadPlainWalletSync(new TextDecoder().decode(plain));
}

/** Load either a plain or password-protected wallet file. */
export async function loadWalletFile(
  content: string,
  password?: string,
): Promise<WalletFile> {
  if (isPasswordProtectedWallet(content)) {
    return decryptWalletFile(content, password ?? '');
  }
  return loadPlainWalletSync(content);
}

/** Rebuild a stored key (EC or PQ) from its serialized form. */
function keyFromData(keyData: {
  privateKey: string;
  address?: string;
  pubkey?: string;
  keyType?: string;
  network?: string;
  role?: string;
}): WalletKey {
  const role =
    keyData.role === 'bigtangle' || keyData.role === 'ethereum' ? keyData.role : undefined;
  const keyType = keyData.keyType === 'EC' ? 'EC' : 'PQ';
  const privateKey = keyData.privateKey?.trim();
  if (!privateKey || !/^[0-9a-fA-F]+$/.test(privateKey)) {
    throw new Error('This wallet file contains an invalid private key.');
  }

  // The file already carries the address and public key. Recovering them from
  // an ML-DSA private key is the expensive part of loading a wallet on a
  // phone, so only derive when an older/short file omitted them.
  if (keyData.address?.trim() && keyData.pubkey?.trim()) {
    return {
      address: keyData.address.trim(),
      pubkey: keyData.pubkey.trim(),
      privateKey,
      keyType,
      network: keyData.network ?? (keyType === 'EC' ? networkName() : undefined),
      role,
    };
  }

  if (keyType === 'EC') {
    const ecKey = ECKey.fromPrivate(Utils.HEX.decode(privateKey), true);
    return {
      address: ecKey.toAddressString(networkParams()),
      pubkey: Utils.HEX.encode(ecKey.getPubKey()),
      privateKey,
      keyType: 'EC',
      network: keyData.network ?? networkName(),
      role,
    };
  }

  const pqKey = PQKey.fromPrivateKey(Utils.HEX.decode(privateKey));
  return {
    address: pqKeyAddress(pqKey),
    pubkey: pqKey.getPublicKeyAsHex(),
    privateKey: pqKey.getPrivateKeyHex(),
    keyType: 'PQ',
    role,
  };
}

/**
 * Load a plain wallet JSON. Password-protected files must go through
 * `loadWalletFile`/`decryptWalletFile` with their password.
 */
export function loadPlainWalletSync(content: string): WalletFile {
  const parsedRoot = JSON.parse(content) as SerializedWallet & {
    salt?: unknown;
    data?: unknown;
  };
  if (parsedRoot.salt !== undefined || parsedRoot.data !== undefined) {
    throw new Error('This wallet file is password-protected. Enter its password to load it.');
  }
  if (!parsedRoot.keys?.length) {
    throw new Error('This file does not contain any wallet keys.');
  }

  const keys = parsedRoot.keys.map(keyFromData);
  const wallet =
    keys.find((k) => k.role === 'bigtangle') ??
    keys.find((k) => (k.keyType ?? 'PQ') === 'PQ') ??
    keys[0];

  return { wallet, keys, credentials: parsedRoot.credentials };
}

/** Address + key count for the locked wallet card (no key material derived). */
export function publicInfoFromContent(content: string): { address: string; keyCount: number } | null {
  try {
    const root = JSON.parse(content) as { keys?: { address?: string }[]; salt?: unknown; data?: unknown };
    if (root.salt !== undefined || root.data !== undefined) return null;
    const address = root.keys?.find((k) => typeof k.address === 'string' && k.address)?.address;
    if (!address) return null;
    return { address, keyCount: root.keys?.length ?? 0 };
  } catch {
    return null;
  }
}

/** Read a document picked by the user. */
export async function readWalletFile(uri: string): Promise<string> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return response.text();
  }
  return FileSystem.readAsStringAsync(uri);
}

/**
 * Save a wallet backup on the device. Native builds write a temporary file and
 * open the share sheet; web gets a normal browser download.
 */
export async function saveWalletFileToDevice(
  content: string,
  fileName: string,
): Promise<string> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return fileName;
  }

  const dir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!dir) throw new Error('No writable directory is available on this device.');
  const path = `${dir}${fileName}`;
  await FileSystem.writeAsStringAsync(path, content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: 'application/json',
      dialogTitle: fileName,
      UTI: 'public.json',
    });
  }
  return path;
}
