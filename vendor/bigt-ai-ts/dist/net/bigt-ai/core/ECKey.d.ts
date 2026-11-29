import { ECPoint } from './ECPoint';
import { ECDSASignature } from './ECDSASignature';
import { TransactionSignature } from '../crypto/TransactionSignature';
import { Address } from './Address';
import { Sha256Hash } from './Sha256Hash';
import { NetworkParameters } from '../params/NetworkParameters';
import { KeyCrypter, KeyParameter } from '../crypto/KeyCrypter';
import { EncryptedData } from '../crypto/EncryptedData';
import { EncryptionType, EncryptableItem } from '../crypto/EncryptableItem';
import { DumpedPrivateKey } from './DumpedPrivateKey';
/**
 * The type of key material backing a {@link Key}. EC keys are legacy
 * ECDSA/secp256k1; PQ keys are post-quantum (ML-DSA-87 / SLH-DSA).
 */
export declare enum KeyType {
    EC = "EC",
    PQ = "PQ"
}
/**
 * Represents a legacy elliptic curve (secp256k1/ECDSA) public and (optionally) private key.
 * Re-introduced alongside {@link PQKey} so legacy addresses can be spent (migrating funds to PQ).
 * This is the TypeScript port of {@link net.bigt-ai.core.ECKey}.
 */
export declare class ECKey implements EncryptableItem {
    /** Sorts oldest keys first, newest last. */
    static readonly AGE_COMPARATOR: (k1: ECKey, k2: ECKey) => number;
    /** Compares pub key bytes lexicographically. */
    static readonly PUBKEY_COMPARATOR: (k1: ECKey, k2: ECKey) => number;
    /** The half order of the secp256k1 curve, used for canonicalising the S value. */
    static readonly HALF_CURVE_ORDER: bigint;
    protected priv: bigint | null;
    protected pub: ECPoint | null;
    protected creationTimeSeconds: number;
    protected keyCrypter: KeyCrypter | null;
    protected encryptedPrivateKey: EncryptedData | null;
    private pubKeyHash;
    /**
     * Generates an entirely new keypair (compressed public key) when called with no
     * arguments; otherwise builds a key from the given private value and public point.
     */
    constructor();
    constructor(priv: bigint | null, pub: ECPoint | null, compressed?: boolean);
    getKeyType(): KeyType;
    /** Generates an entirely new keypair (compressed public key). */
    static createNew(): ECKey;
    /** Legacy alias for {@link #createNew()}. */
    static createNewKey(compressed?: boolean): ECKey;
    /** Converts a private key (as 32-byte big-endian bytes) to an ECKey. */
    static fromPrivateByte(privKeyBytes: Uint8Array): ECKey;
    /** Converts a private key (as hex string) to an ECKey. */
    static fromPrivateString(privKey: string): ECKey;
    /** Converts a private key to an ECKey, deriving the public point. */
    static fromPrivate(privKey: bigint, compressed?: boolean): ECKey;
    static fromPrivate(privKeyBytes: Uint8Array, compressed?: boolean): ECKey;
    /** Creates a key from the given private value and a precalculated public point. */
    static fromPrivateAndPrecalculatedPublic(priv: bigint, pub: ECPoint): ECKey;
    static fromPrivateAndPrecalculatedPublic(priv: Uint8Array, pub: Uint8Array): ECKey;
    /** Creates a public-only key from an elliptic curve point. */
    static fromPublicOnly(pub: ECPoint): ECKey;
    static fromPublicOnly(pubKeyBytes: Uint8Array, compressed?: boolean): ECKey;
    /** Legacy alias for {@link #fromPublicOnly(Uint8Array, boolean)}. */
    static fromPublic(pubKeyBytes: Uint8Array, compressed?: boolean): ECKey;
    /** Creates a public-only key carrying an encrypted private key. */
    static fromEncrypted(encryptedPrivateKey: EncryptedData, keyCrypter: KeyCrypter, pubKey: Uint8Array): ECKey;
    /** Derives the public point for the given private key. */
    static publicPointFromPrivate(privKey: bigint): ECPoint;
    /** Returns the compressed public key bytes derived from the given private key. */
    static publicKeyFromPrivate(privKey: bigint, compressed: boolean): Uint8Array;
    /** Imports a private key from its WIF (base58) representation. */
    static fromWIF(params: NetworkParameters, wif: string): ECKey;
    /** Converts a bigint to a fixed-size big-endian byte array. */
    static bigIntToBytes(bi: bigint, length?: number): Uint8Array;
    /** Converts an unsigned big-endian byte array to a bigint. */
    static bytesToBigInteger(bytes: Uint8Array): bigint;
    /** True if the given pubkey bytes have canonical SEC1 encoding. */
    static isPubKeyCanonical(pubkey: Uint8Array): boolean;
    /** Verifies the given ECDSA signature against the message hash using the public key bytes. */
    static verify(data: Uint8Array, signature: TransactionSignature, pub: Uint8Array): boolean;
    /** Verifies the given bitcoin-encoded (DER + sighash byte) ECDSA signature against a hash. */
    static verify(data: Uint8Array, signature: Uint8Array, pub: Uint8Array): boolean;
    getPubKeyHash(): Uint8Array;
    getPubKey(): Uint8Array;
    getPubKeyBytes(): Uint8Array;
    getPublicKeyBytes(): Uint8Array;
    getPublicKeyAsHex(): string;
    getPubKeyPoint(): ECPoint | null;
    getPrivKey(): bigint;
    getPrivKeyBytes(): Uint8Array;
    getPrivateKeyAsHex(): string;
    isCompressed(): boolean;
    /** Returns a copy of this key, but with the public point in uncompressed form. */
    decompress(): ECKey;
    isPubKeyOnly(): boolean;
    hasPrivKey(): boolean;
    hasPrivateKey(): boolean;
    isWatching(): boolean;
    /** Signs the given hash and returns a canonicalised TransactionSignature (SIGHASH_ALL). */
    sign(data: Sha256Hash): TransactionSignature;
    /** Sign with optional decryption if the key is encrypted. */
    signWithAesKey(data: Sha256Hash, aesKey: KeyParameter | null): Promise<TransactionSignature>;
    /** Low-level signing: RFC6979 deterministic ECDSA over secp256k1, then canonicalised. */
    protected doSign(data: Sha256Hash, privateKeyForSigning: bigint): TransactionSignature;
    verify(hash: Uint8Array, signature: Uint8Array): boolean;
    verify(sigHash: Sha256Hash, signature: TransactionSignature): boolean;
    /** Returns the legacy base58 address (hash160) corresponding to the public part of this key. */
    toAddress(params: NetworkParameters): Address;
    /** Alias for {@link #toAddress(NetworkParameters)}, matching the PQKey API. */
    toAddressWithParams(params: NetworkParameters): Address;
    toAddressString(params: NetworkParameters): string;
    encrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<ECKey>;
    decrypt(aesKey: KeyParameter): Promise<ECKey>;
    decrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<ECKey>;
    /** Decrypts the key if it is encrypted and an AES key is supplied; otherwise returns this. */
    maybeDecrypt(aesKey: KeyParameter | null): Promise<ECKey>;
    isEncrypted(): boolean;
    getEncryptionType(): EncryptionType;
    getEncryptedData(): EncryptedData | null;
    getEncryptedPrivateKey(): EncryptedData | null;
    getKeyCrypter(): KeyCrypter | null;
    getSecretBytes(): Uint8Array | null;
    getCreationTimeSeconds(): number;
    setCreationTimeSeconds(newCreationTimeSeconds: number): void;
    /** Exports the private key in WIF (Wallet Import Format, base58). */
    getPrivateKeyEncoded(params: NetworkParameters): DumpedPrivateKey;
    getPrivateKeyAsWiF(params: NetworkParameters): string;
    equals(other: any): boolean;
    hashCode(): number;
    toString(): string;
    formatKeyWithAddress(includePrivateKeys: boolean, builder: string[], params?: NetworkParameters): void;
    private static compactSignature;
}
export declare namespace ECKey {
    class MissingPrivateKeyException extends Error {
        constructor(message?: string);
    }
    class KeyIsEncryptedException extends MissingPrivateKeyException {
        constructor(message?: string);
    }
}
export { ECDSASignature };
//# sourceMappingURL=ECKey.d.ts.map