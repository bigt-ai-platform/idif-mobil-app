/**
 * Minimal did:key crypto for React Native.
 *
 * The dai platform accepts Ed25519 `did:key:z…` identities for challenge
 * login and for author signatures on `social.*` records (see
 * `packages/did/src/index.ts` and `packages/core/src/recordSig.ts` in ../dai).
 * This module implements just the subset the mobile client needs:
 *
 *   - an Ed25519 keypair stored as a 32-byte seed
 *   - did:key encoding (`multicodec 0xed ‖ pubkey`, base58btc)
 *   - challenge signing (hex nonce bytes)
 *   - record-digest signing (hex sha256 bytes)
 *   - canonical record JSON + digest, byte-identical to @dai/core
 */
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MULTICODEC_ED25519 = 0xed;

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0) throw new Error('hex string must have an even length');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    const byte = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(byte)) throw new Error('invalid hex string');
    out[i] = byte;
  }
  return out;
}

export function utf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

/** base58btc (Bitcoin alphabet), enough for did:key multibase `z…`. */
export function base58Encode(input: Uint8Array): string {
  if (input.length === 0) return '';
  let zeros = 0;
  while (zeros < input.length && input[zeros] === 0) zeros += 1;

  const digits: number[] = [];
  for (let i = zeros; i < input.length; i += 1) {
    let carry = input[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }

  let out = '1'.repeat(zeros);
  for (let i = digits.length - 1; i >= 0; i -= 1) out += BASE58_ALPHABET[digits[i]];
  return out;
}

export function base58Decode(value: string): Uint8Array {
  let zeros = 0;
  while (zeros < value.length && value[zeros] === '1') zeros += 1;

  const bytes: number[] = [];
  for (let i = zeros; i < value.length; i += 1) {
    const digit = BASE58_ALPHABET.indexOf(value[i]);
    if (digit < 0) throw new Error('invalid base58 character');
    let carry = digit;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }

  const out = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < bytes.length; i += 1) out[out.length - 1 - i] = bytes[i];
  return out;
}

function encodeUvarint(value: number): Uint8Array {
  const out: number[] = [];
  let n = value;
  while (n >= 0x80) {
    out.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  out.push(n);
  return new Uint8Array(out);
}

function decodeUvarint(data: Uint8Array, offset: number): { value: number; length: number } {
  let value = 0;
  let shift = 0;
  let length = 0;
  for (let i = offset; i < data.length; i += 1) {
    const byte = data[i];
    value += (byte & 0x7f) * 2 ** shift;
    length += 1;
    if ((byte & 0x80) === 0) return { value, length };
    shift += 7;
    if (shift > 49) break;
  }
  throw new Error('invalid uvarint');
}

export function didFromEd25519PublicKey(publicKey: Uint8Array): string {
  if (publicKey.length !== 32) throw new Error('ed25519 public key must be 32 bytes');
  const multicodec = encodeUvarint(MULTICODEC_ED25519);
  const bytes = new Uint8Array(multicodec.length + publicKey.length);
  bytes.set(multicodec, 0);
  bytes.set(publicKey, multicodec.length);
  return `did:key:z${base58Encode(bytes)}`;
}

export function ed25519PublicKeyFromDid(did: string): Uint8Array {
  if (!did.startsWith('did:key:z')) throw new Error('unsupported DID format');
  const decoded = base58Decode(did.slice('did:key:z'.length));
  const { value, length } = decodeUvarint(decoded, 0);
  if (value !== MULTICODEC_ED25519) throw new Error('DID is not an Ed25519 key');
  return decoded.slice(length);
}

export function didFromSeed(seed: Uint8Array): string {
  return didFromEd25519PublicKey(ed25519.getPublicKey(seed));
}

/** Challenge-response signature: Ed25519 over the nonce bytes (hex). */
export function signChallengeHex(seed: Uint8Array, nonceHex: string): string {
  return bytesToHex(ed25519.sign(hexToBytes(nonceHex), seed));
}

/** Record-author signature: Ed25519 over the sha256 record digest bytes (hex). */
export function signDigestHex(seed: Uint8Array, digestHex: string): string {
  return bytesToHex(ed25519.sign(hexToBytes(digestHex), seed));
}

export function verifyDigestHex(did: string, digestHex: string, sigHex: string): boolean {
  try {
    return ed25519.verify(hexToBytes(sigHex), hexToBytes(digestHex), ed25519PublicKeyFromDid(did));
  } catch {
    return false;
  }
}

export function sha256Hex(bytes: Uint8Array): string {
  return bytesToHex(sha256(bytes));
}

/**
 * Canonical JSON for record signatures — sorted keys at every level with
 * `sig`/`sigScheme` stripped. Mirrors `canonicalize()` in
 * `packages/core/src/recordSig.ts` exactly.
 */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (key === 'sig' || key === 'sigScheme') continue;
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

export function canonicalRecordJson(record: Record<string, unknown>): string {
  return JSON.stringify(canonicalize(record));
}

export function recordDigestHex(record: Record<string, unknown>): string {
  return sha256Hex(utf8(canonicalRecordJson(record)));
}

export function isValidDidKey(did: string): boolean {
  try {
    ed25519PublicKeyFromDid(did);
    return true;
  } catch {
    return false;
  }
}
