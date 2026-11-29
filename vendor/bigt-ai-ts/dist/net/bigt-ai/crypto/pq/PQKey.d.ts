import { KeyBundle } from './KeyBundle';
import { SignatureBundle } from './SignatureBundle';
import { PQAddress } from './PQAddress';
import { Sha256Hash } from '../../core/Sha256Hash';
import { NetworkParameters } from '../../params/NetworkParameters';
import { KeyCrypter, KeyParameter } from '../KeyCrypter';
import { EncryptedData } from '../EncryptedData';
import { EncryptionType, EncryptableItem } from '../EncryptableItem';
import { KeyType } from '../../core/ECKey';
export declare class PQKey implements EncryptableItem {
    protected mlDsaPrivateKey: Uint8Array;
    protected slhDsaPrivateKey: Uint8Array;
    protected keyBundle: KeyBundle;
    protected network: number;
    protected creationTimeSeconds: number;
    protected keyCrypter: KeyCrypter | null;
    protected encryptedPrivateKey: EncryptedData | null;
    protected mlDsaSeed: Uint8Array | null;
    protected slhDsaSeed: Uint8Array | null;
    protected constructor();
    protected constructor(mlDsaPrivateKey: Uint8Array, slhDsaPrivateKey: Uint8Array, keyBundle: KeyBundle, network: number, mlDsaSeed?: Uint8Array | null, slhDsaSeed?: Uint8Array | null);
    /** Legacy key-type discriminator, matching {@link KeyType#PQ}. */
    getKeyType(): KeyType;
    static createNew(network?: number): PQKey;
    /** ML-DSA-87 only key (FIPS 204). Matches Java PQKey.fromMLDSA(). */
    static fromMLDSA(mlDsaSeed: Uint8Array, network?: number): PQKey;
    static fromSeeds(mlDsaSeed: Uint8Array, slhDsaSeed: Uint8Array, network?: number): PQKey;
    /**
     * Imports a seed-based PQ key from hex, compatible with
     * {@link #getPrivateKeySeedAsHex()}: 64 hex chars (32-byte ML-DSA seed) for
     * ML-DSA-only keys, or 128 hex chars (64-byte dual seed) for dual keys.
     * Matches Java PQKey.fromPrivateKeyHex(String).
     */
    static fromPrivateKeyHex(hex: string, network?: number): PQKey;
    static fromKeyMaterial(keyMaterial: Uint8Array, network?: number): PQKey;
    /**
     * Creates a PQKey (public-only) from a KeyBundle,
     * matching Java PQKey.fromPublicOnly(KeyBundle).
     */
    static fromPublicOnly(keyBundle: KeyBundle, network?: number): PQKey;
    /**
     * Creates a PQKey (public-only) from prefixed public key bytes (0x05 + bundle),
     * matching Java PQKey.fromPublicOnly(byte[] prefixedPubkey).
     */
    static fromPublicOnly(pubBytes: Uint8Array, network?: number): PQKey;
    /**
     * Creates a PQKey (public-only) from raw key bundle bytes,
     * matching Java PQKey.fromPublicOnlyBytes(byte[] keyBundleBytes).
     */
    static fromPublicOnlyBytes(keyBundleBytes: Uint8Array, network?: number): PQKey;
    static fromPrefixedPublicKey(pubBytes: Uint8Array, network?: number): PQKey;
    getKeyBundle(): KeyBundle;
    /** Prefixed public key (0x05 + bundle), matching Java getPublicKeyBytes(). */
    getPublicKeyBytes(): Uint8Array;
    /** Raw key bundle bytes, matching Java getKeyBundleBytes(). */
    getKeyBundleBytes(): Uint8Array;
    getPrefixedPublicKeyBytes(): Uint8Array;
    /** Alias for getPublicKeyBytes - matches ECKey API */
    getPubKey(): Uint8Array;
    /** Alias for getPublicKeyBytes */
    getPubKeyBytes(): Uint8Array;
    getPrivateKeyBytes(): Uint8Array;
    static fromPrivateKey(encoded: Uint8Array, network?: number): PQKey;
    getMLDSAPrivateKey(): Uint8Array;
    getSLHDSAPrivateKey(): Uint8Array;
    sign(data: Sha256Hash, includeSlhDsa?: boolean): SignatureBundle;
    /** Sign with optional decryption if encrypted */
    signWithAesKey(data: Sha256Hash, aesKey: KeyParameter | null): Promise<SignatureBundle>;
    isEncrypted(): boolean;
    isWatching(): boolean;
    hasPrivateKey(): boolean;
    encrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<PQKey>;
    decrypt(aesKey: KeyParameter): Promise<PQKey>;
    decrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<PQKey>;
    toAddress(): PQAddress;
    /** Convenience method matching ECKey's toAddress(params) pattern */
    toAddressWithParams(params: NetworkParameters): PQAddress;
    /** Matches Java PQKey.toAddressString(params), which returns the PQ address hex. */
    toAddressString(params: NetworkParameters): string;
    /**
     * Returns the compact seed-based private key in hex, compatible with
     * {@link #fromPrivateKeyHex(String)}: 64 hex chars (32-byte ML-DSA seed) for
     * ML-DSA-only keys, or 128 hex chars (64-byte dual seed) for dual keys. This
     * is the WIF-equivalent "PQ key file" for backup/import. Returns {@code null}
     * for public-only or bundle-imported keys that carry no seed. Matches Java
     * PQKey.getPrivateKeySeedAsHex().
     */
    getPrivateKeySeedAsHex(): string | null;
    toAddressHex(): string;
    getPrivateKeyHex(): string;
    getPublicKeyAsHex(): string;
    /** Returns RIPE160(SHA256(pubKey)) - matches ECKey.getPubKeyHash() */
    getPubKeyHash(): Uint8Array;
    /** Format key information for display */
    formatKeyWithAddress(includePrivateKeys: boolean, builder: string[]): void;
    getCreationTimeSeconds(): number;
    setCreationTimeSeconds(t: number): void;
    getKeyCrypter(): KeyCrypter | null;
    getEncryptedData(): EncryptedData | null;
    getEncryptionType(): EncryptionType;
    getSecretBytes(): Uint8Array | null;
    /** ECKey-compat: returns empty - PQKey doesn't support this */
    getPrivKeyBytes(): Uint8Array;
    protected encodePrivateKeys(): Uint8Array;
    private static decodePrivateKeys;
    static readonly PUBKEY_COMPARATOR: (k1: PQKey, k2: PQKey) => number;
    static readonly AGE_COMPARATOR: (k1: PQKey, k2: PQKey) => number;
    static verify(data: Sha256Hash, sigBundle: SignatureBundle, pubBytes: Uint8Array): boolean;
    static verifyWithBundle(data: Sha256Hash, sigBundle: SignatureBundle, keyBundle: KeyBundle): boolean;
    equals(other: PQKey): boolean;
    static createNewKey(compressed?: boolean): PQKey;
}
export declare namespace PQKey {
    class MissingPrivateKeyException extends Error {
        constructor(message?: string);
    }
    class KeyIsEncryptedException extends MissingPrivateKeyException {
        constructor(message?: string);
    }
}
//# sourceMappingURL=PQKey.d.ts.map