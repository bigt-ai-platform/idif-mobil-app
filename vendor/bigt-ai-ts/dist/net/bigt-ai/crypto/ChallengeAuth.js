import { PQKey } from '../crypto/pq/PQKey.js';
import { SignatureBundle } from '../crypto/pq/SignatureBundle.js';
import { Sha256Hash } from '../core/Sha256Hash.js';
import { Utils } from '../utils/Utils.js';
import { DidKey } from './DidKey.js';
const DEFAULT_CHALLENGE_EXPIRY_MS = 5 * 60 * 1000;
export class ChallengeAuth {
    /**
     * Creates a cryptographically random challenge nonce.
     * @param expiryMs - Time in milliseconds until the challenge expires (default 5 minutes)
     */
    static createChallenge(expiryMs = DEFAULT_CHALLENGE_EXPIRY_MS) {
        const nonceBytes = new Uint8Array(32);
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
            crypto.getRandomValues(nonceBytes);
        }
        else {
            for (let i = 0; i < 32; i++) {
                nonceBytes[i] = Math.floor(Math.random() * 256);
            }
        }
        const nonce = Array.from(nonceBytes)
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
        return {
            nonce,
            expiresAt: Date.now() + expiryMs,
        };
    }
    /**
     * Signs a challenge nonce with the given PQKey.
     * The message signed is SHA-256(nonce).
     * Returns the signature as a hex-encoded serialized SignatureBundle.
     */
    static async signChallenge(nonce, key) {
        const nonceBytes = hexToBytes(nonce);
        const messageHash = Sha256Hash.of(nonceBytes);
        const signature = key.sign(messageHash);
        return Utils.HEX.encode(signature.serialize());
    }
    /**
     * Verifies a signed challenge against a DID's public key.
     */
    static verifyChallengeWithDid(did, nonce, signatureHex) {
        const pubKey = DidKey.toPQKey(did);
        return ChallengeAuth.verifyChallengeWithPublicKey(nonce, signatureHex, pubKey);
    }
    /**
     * Verifies a signed challenge against a raw public key.
     */
    static verifyChallengeWithPublicKey(nonce, signatureHex, pubKey) {
        const nonceBytes = hexToBytes(nonce);
        const messageHash = Sha256Hash.of(nonceBytes);
        const sigBytes = Utils.HEX.decode(signatureHex);
        const sigBundle = SignatureBundle.deserialize(sigBytes);
        return PQKey.verify(messageHash, sigBundle, pubKey.getPublicKeyBytes());
    }
    /**
     * Signs a challenge nonce and returns the complete challenge response.
     */
    static async createResponse(did, nonce, key) {
        const signature = await ChallengeAuth.signChallenge(nonce, key);
        return { did, nonce, signature };
    }
}
function hexToBytes(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
        bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return bytes;
}
