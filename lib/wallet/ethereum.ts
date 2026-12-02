/**
 * Bigt-Ai EC key → Ethereum address (ported from ../wallet/lib/eth/address.ts).
 *
 * The legacy EC key is a plain 32-byte secp256k1 secret, so it is also a valid
 * Ethereum private key. Address = last 20 bytes of
 * keccak256(uncompressed 64-byte public key), shown with EIP-55 checksum.
 *
 * PQ keys have no secp256k1 point and therefore no Ethereum address.
 */
import * as secp256k1 from 'secp256k1';
import { keccak_256 } from '@noble/hashes/sha3.js';

import { bytesToHex, hexToBytes } from '@/services/backend/did';

/** EIP-55 checksum address (`0x` + mixed case) for a 20-byte hex input. */
export function toChecksumAddress(address: string): string {
  const clean = address.replace(/^0x/i, '').toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(clean)) throw new Error('Invalid Ethereum address');
  const digest = keccak_256(new TextEncoder().encode(clean));
  let out = '0x';
  for (let i = 0; i < clean.length; i += 1) {
    const nibble = (digest[i >> 1] >> (i % 2 === 0 ? 4 : 0)) & 0x0f;
    out += nibble >= 8 ? clean[i].toUpperCase() : clean[i];
  }
  return out;
}

/**
 * Deriving the Ethereum address runs secp256k1 in the native module and is
 * called from the wallet-key row on every render. Cache the (public) result
 * per key so opening the screen does not re-derive it each time.
 */
const ethereumAddressCache = new Map<string, string>();

/** EIP-55 Ethereum address for a 32-byte secp256k1 private key. */
export function ethereumAddressFromPrivateKey(privateKeyHex: string): string {
  const cacheKey = privateKeyHex.toLowerCase();
  const cached = ethereumAddressCache.get(cacheKey);
  if (cached) return cached;
  const priv = hexToBytes(privateKeyHex);
  if (priv.length !== 32) throw new Error('Ethereum private key must be 32 bytes');
  if (!secp256k1.privateKeyVerify(priv)) throw new Error('Invalid secp256k1 private key');
  const publicKey = secp256k1.publicKeyCreate(priv, false);
  const digest = keccak_256(publicKey.subarray(1));
  const address = toChecksumAddress(bytesToHex(digest.subarray(12)));
  ethereumAddressCache.set(cacheKey, address);
  return address;
}
