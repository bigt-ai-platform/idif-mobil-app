import { PQKey } from '../crypto/pq/PQKey';
export interface DidDocument {
    '@context': string[];
    id: string;
    verificationMethod: DidVerificationMethod[];
    authentication: string[];
    assertionMethod: string[];
    keyAgreement: string[];
}
export interface DidVerificationMethod {
    id: string;
    type: string;
    controller: string;
    publicKeyBase58: string;
}
export declare class DidKey {
    /**
     * Creates a did:key identifier from a PQKey's public key.
     * Uses secp256k1 multicodec (0xe7) and multibase base58btc.
     */
    static fromPQKey(key: PQKey): string;
    /** @deprecated Use fromPQKey */
    static fromECKey(key: PQKey): string;
    /** @deprecated Use toPQKey */
    static toECKey(did: string): PQKey;
    /**
     * Creates a did:key from raw public key bytes (33-byte compressed secp256k1 public key).
     */
    static fromPublicKeyBytes(pubKeyBytes: Uint8Array): string;
    /**
     * Extracts raw public key bytes (33 bytes, compressed) from a did:key string.
     */
    static getPublicKeyBytes(did: string): Uint8Array;
    /**
     * Creates a PQKey (public-only) from a did:key string.
     */
    static toPQKey(did: string): PQKey;
    /**
     * Resolves a did:key to a DID document (W3C DID Core compliant).
     */
    static resolve(did: string): DidDocument;
    /**
     * Creates a short fingerprint identifier from public key bytes.
     */
    private static fingerprint;
    /**
     * Verifies that a DID is well-formed and has valid multicodec.
     */
    static isValid(did: string): boolean;
    /**
     * Creates a did:key from private key seed material (64 bytes).
     */
    static fromPrivateKeyBytes(privKeyBytes: Uint8Array): string;
}
//# sourceMappingURL=DidKey.d.ts.map