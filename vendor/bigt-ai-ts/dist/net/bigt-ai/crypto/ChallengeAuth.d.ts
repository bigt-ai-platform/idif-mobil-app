import { PQKey } from '../crypto/pq/PQKey';
export interface Challenge {
    nonce: string;
    expiresAt: number;
    did?: string;
}
export interface ChallengeResponse {
    did: string;
    nonce: string;
    signature: string;
}
export declare class ChallengeAuth {
    /**
     * Creates a cryptographically random challenge nonce.
     * @param expiryMs - Time in milliseconds until the challenge expires (default 5 minutes)
     */
    static createChallenge(expiryMs?: number): Challenge;
    /**
     * Signs a challenge nonce with the given PQKey.
     * The message signed is SHA-256(nonce).
     * Returns the signature as a hex-encoded serialized SignatureBundle.
     */
    static signChallenge(nonce: string, key: PQKey): Promise<string>;
    /**
     * Verifies a signed challenge against a DID's public key.
     */
    static verifyChallengeWithDid(did: string, nonce: string, signatureHex: string): boolean;
    /**
     * Verifies a signed challenge against a raw public key.
     */
    static verifyChallengeWithPublicKey(nonce: string, signatureHex: string, pubKey: PQKey): boolean;
    /**
     * Signs a challenge nonce and returns the complete challenge response.
     */
    static createResponse(did: string, nonce: string, key: PQKey): Promise<ChallengeResponse>;
}
//# sourceMappingURL=ChallengeAuth.d.ts.map