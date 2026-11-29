import { PQKey } from '../crypto/pq/PQKey.js';
import { Base58 } from '../utils/Base58.js';
import { sha256 } from '@noble/hashes/sha256';
const MULTICODEC_SECP256K1_PUB = 0xe7;
function encodeUvarint(value) {
    const bytes = [];
    while (value > 0x7f) {
        bytes.push((value & 0x7f) | 0x80);
        value >>>= 7;
    }
    bytes.push(value & 0x7f);
    return new Uint8Array(bytes);
}
function decodeUvarint(data, offset) {
    let value = 0;
    let shift = 0;
    let i = offset;
    while (i < data.length) {
        const byte = data[i];
        value |= (byte & 0x7f) << shift;
        i++;
        if (!(byte & 0x80))
            break;
        shift += 7;
    }
    return { value, length: i - offset };
}
function bytesToHex(bytes) {
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}
function hexToBytes(hex) {
    const result = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        result[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return result;
}
const DID_KEY_PREFIX = 'did:key:';
export class DidKey {
    /**
     * Creates a did:key identifier from a PQKey's public key.
     * Uses secp256k1 multicodec (0xe7) and multibase base58btc.
     */
    static fromPQKey(key) {
        const pubKeyBytes = key.getPubKey();
        return DidKey.fromPublicKeyBytes(pubKeyBytes);
    }
    /** @deprecated Use fromPQKey */
    static fromECKey(key) {
        return DidKey.fromPQKey(key);
    }
    /** @deprecated Use toPQKey */
    static toECKey(did) {
        return DidKey.toPQKey(did);
    }
    /**
     * Creates a did:key from raw public key bytes (33-byte compressed secp256k1 public key).
     */
    static fromPublicKeyBytes(pubKeyBytes) {
        const multicodec = encodeUvarint(MULTICODEC_SECP256K1_PUB);
        const combined = new Uint8Array(multicodec.length + pubKeyBytes.length);
        combined.set(multicodec, 0);
        combined.set(pubKeyBytes, multicodec.length);
        const base58 = Base58.encode(combined);
        return `${DID_KEY_PREFIX}z${base58}`;
    }
    /**
     * Extracts raw public key bytes (33 bytes, compressed) from a did:key string.
     */
    static getPublicKeyBytes(did) {
        if (!did.startsWith(DID_KEY_PREFIX)) {
            throw new Error(`Invalid DID: must start with "${DID_KEY_PREFIX}"`);
        }
        const afterPrefix = did.slice(DID_KEY_PREFIX.length);
        if (!afterPrefix.startsWith('z')) {
            throw new Error('Invalid DID: unsupported multibase encoding (expected "z" for base58btc)');
        }
        const base58Str = afterPrefix.slice(1);
        const decoded = Base58.decode(base58Str);
        const { value: codec, length } = decodeUvarint(decoded, 0);
        if (codec !== MULTICODEC_SECP256K1_PUB) {
            throw new Error(`Invalid DID: expected multicodec 0x${MULTICODEC_SECP256K1_PUB.toString(16)}, got 0x${codec.toString(16)}`);
        }
        const keyBytes = decoded.slice(length);
        if (keyBytes.length !== 33) {
            throw new Error(`Invalid DID: expected 33-byte compressed public key, got ${keyBytes.length} bytes`);
        }
        return keyBytes;
    }
    /**
     * Creates a PQKey (public-only) from a did:key string.
     */
    static toPQKey(did) {
        const pubKeyBytes = DidKey.getPublicKeyBytes(did);
        return PQKey.fromPublicOnly(pubKeyBytes);
    }
    /**
     * Resolves a did:key to a DID document (W3C DID Core compliant).
     */
    static resolve(did) {
        if (!did.startsWith(DID_KEY_PREFIX)) {
            throw new Error(`Invalid DID: must start with "${DID_KEY_PREFIX}"`);
        }
        const afterPrefix = did.slice(DID_KEY_PREFIX.length);
        if (!afterPrefix.startsWith('z')) {
            throw new Error('Invalid DID: unsupported multibase encoding (expected "z" for base58btc)');
        }
        const base58Str = afterPrefix.slice(1);
        const decoded = Base58.decode(base58Str);
        const { value: codec, length } = decodeUvarint(decoded, 0);
        if (codec !== MULTICODEC_SECP256K1_PUB) {
            throw new Error(`Invalid DID: expected multicodec 0xe7, got 0x${codec.toString(16)}`);
        }
        const pubKeyBytes = decoded.slice(length);
        const publicKeyBase58 = Base58.encode(pubKeyBytes);
        const fingerprint = DidKey.fingerprint(pubKeyBytes);
        const vmId = `${did}#${fingerprint}`;
        return {
            '@context': [
                'https://www.w3.org/ns/did/v1',
                'https://w3id.org/security/suites/secp256k1-2019/v1',
            ],
            id: did,
            verificationMethod: [
                {
                    id: vmId,
                    type: 'EcdsaSecp256k1VerificationKey2019',
                    controller: did,
                    publicKeyBase58,
                },
            ],
            authentication: [vmId],
            assertionMethod: [vmId],
            keyAgreement: [vmId],
        };
    }
    /**
     * Creates a short fingerprint identifier from public key bytes.
     */
    static fingerprint(pubKeyBytes) {
        const hash = sha256(pubKeyBytes);
        return Base58.encode(hash.slice(0, 16));
    }
    /**
     * Verifies that a DID is well-formed and has valid multicodec.
     */
    static isValid(did) {
        try {
            DidKey.getPublicKeyBytes(did);
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * Creates a did:key from private key seed material (64 bytes).
     */
    static fromPrivateKeyBytes(privKeyBytes) {
        const seed = new Uint8Array(64);
        seed.set(privKeyBytes.slice(0, Math.min(privKeyBytes.length, 64)), 0);
        const key = PQKey.fromKeyMaterial(seed);
        return DidKey.fromPQKey(key);
    }
}
