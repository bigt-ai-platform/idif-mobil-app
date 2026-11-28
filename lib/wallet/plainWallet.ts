/**
 * Plain (unencrypted) wallet JSON.
 *
 * A wallet file is stored as a `SerializedWallet` object — `keys[]` with no
 * `salt`/`data` — or as the scrypt password-protected layout from ../wallet.
 * Without a password, access on native is gated by the device credential
 * (PIN / fingerprint / face); the web build requires a wallet password.
 */

export interface PlainWalletKey {
  address: string;
  pubkey: string;
  privateKey: string;
  /** Key algorithm: PQ (default) or the legacy EC key. */
  keyType?: string;
  /** Network the EC address was derived on (EC keys only). */
  network?: string;
  /** Wallet role: the Bigtangle key or the Ethereum (EVM) key. */
  role?: 'bigtangle' | 'ethereum';
}

export interface PlainWalletJson {
  keys: PlainWalletKey[];
  /** Optional legacy wallet web-login credentials. */
  credentials?: unknown;
}

/**
 * Serialize one key (or every key of a multi-key wallet) as a plain wallet
 * JSON file.
 */
export function serializePlainWallet(
  keys: PlainWalletKey | PlainWalletKey[],
  credentials?: unknown,
): string {
  const serialized: PlainWalletJson = { keys: Array.isArray(keys) ? keys : [keys] };
  if (credentials) serialized.credentials = credentials;
  return JSON.stringify(serialized, null, 2);
}
