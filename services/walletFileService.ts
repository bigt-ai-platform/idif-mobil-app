/**
 * Wallet-file utilities (ported from ../wallet).
 *
 * A wallet file is plain JSON with one or more keys:
 *   { "keys": [{ address, pubkey, privateKey, keyType, network, role }] }
 *
 * There is deliberately no wallet/master password in this app. The file is
 * persisted locally and only loaded into memory after the device credential
 * (PIN / fingerprint / face) succeeds. See store/walletStore.ts.
 */
import '@/lib/polyfills/crypto';

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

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

/** A single post-quantum key (Bigtangle role). */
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

/** New wallets are dual-key: PQ for Bigtangle and EC for Ethereum. */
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

/** Rebuild a stored key (EC or PQ) from its serialized form. */
function keyFromData(keyData: {
  privateKey: string;
  keyType?: string;
  network?: string;
  role?: string;
}): WalletKey {
  const role =
    keyData.role === 'bigtangle' || keyData.role === 'ethereum' ? keyData.role : undefined;

  if (keyData.keyType === 'EC') {
    const ecKey = ECKey.fromPrivate(Utils.HEX.decode(keyData.privateKey), true);
    return {
      address: ecKey.toAddressString(networkParams()),
      pubkey: Utils.HEX.encode(ecKey.getPubKey()),
      privateKey: keyData.privateKey,
      keyType: 'EC',
      network: keyData.network ?? networkName(),
      role,
    };
  }

  const pqKey = PQKey.fromPrivateKey(Utils.HEX.decode(keyData.privateKey));
  return {
    address: pqKeyAddress(pqKey),
    pubkey: pqKey.getPublicKeyAsHex(),
    privateKey: pqKey.getPrivateKeyHex(),
    keyType: 'PQ',
    role,
  };
}

/**
 * Load a plain wallet JSON. Password-protected files from the legacy wallet
 * app are rejected: this app has no master vault password.
 */
export function loadPlainWalletSync(content: string): WalletFile {
  const parsedRoot = JSON.parse(content) as SerializedWallet & {
    salt?: unknown;
    data?: unknown;
  };
  if (parsedRoot.salt !== undefined || parsedRoot.data !== undefined) {
    throw new Error(
      'This wallet file is password-protected. Export an unencrypted wallet file from the wallet app first.',
    );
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
