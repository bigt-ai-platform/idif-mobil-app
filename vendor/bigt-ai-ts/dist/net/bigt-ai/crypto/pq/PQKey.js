import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_256s } from '@noble/post-quantum/slh-dsa.js';
import { PQConstants } from './PQConstants.js';
import { KeyBundle, KeyBundleEntry } from './KeyBundle.js';
import { SignatureBundle, SignatureBundleEntry } from './SignatureBundle.js';
import { PQAddress } from './PQAddress.js';
import { Sha256Hash } from '../../core/Sha256Hash.js';
import { Utils } from '../../utils/Utils.js';
import { EncryptionType } from '../EncryptableItem.js';
import { KeyType } from '../../core/ECKey.js';
import { sha256Drbg, MLDSA_SEED_BYTES, SLHDSA_SEED_BYTES } from './sha256Drbg.js';
export class PQKey {
    constructor(...args) {
        this.keyCrypter = null;
        this.encryptedPrivateKey = null;
        this.mlDsaSeed = null;
        this.slhDsaSeed = null;
        if (args.length === 0) {
            this.mlDsaPrivateKey = new Uint8Array(0);
            this.slhDsaPrivateKey = new Uint8Array(0);
            this.keyBundle = null;
            this.network = 0;
        }
        else {
            this.mlDsaPrivateKey = args[0];
            this.slhDsaPrivateKey = args[1];
            this.keyBundle = args[2];
            this.network = args[3];
            if (args.length > 4)
                this.mlDsaSeed = args[4] ?? null;
            if (args.length > 5)
                this.slhDsaSeed = args[5] ?? null;
        }
        this.creationTimeSeconds = Utils.currentTimeSeconds();
    }
    /** Legacy key-type discriminator, matching {@link KeyType#PQ}. */
    getKeyType() {
        return KeyType.PQ;
    }
    static createNew(network = PQConstants.NETWORK_TESTNET) {
        // Default: ML-DSA-87 only (FIPS 204), matching Java PQKey.createNew().
        // Dual (SLH-DSA) keys are created explicitly via fromSeeds().
        const mlDsaSeed = new Uint8Array(MLDSA_SEED_BYTES);
        crypto.getRandomValues(mlDsaSeed);
        return PQKey.fromMLDSA(mlDsaSeed, network);
    }
    /** ML-DSA-87 only key (FIPS 204). Matches Java PQKey.fromMLDSA(). */
    static fromMLDSA(mlDsaSeed, network = PQConstants.NETWORK_TESTNET) {
        if (mlDsaSeed.length !== MLDSA_SEED_BYTES)
            throw new Error(`ML-DSA seed must be ${MLDSA_SEED_BYTES} bytes`);
        // Match Java BC DigestRandomGenerator(SHA256) behavior:
        // seed → SHA256-DRBG → ξ → FIPS 204 ML-DSA.KeyGen
        const xi = sha256Drbg(mlDsaSeed, MLDSA_SEED_BYTES);
        const mlKp = ml_dsa87.keygen(xi);
        const entries = [
            new KeyBundleEntry(PQConstants.ALG_ML_DSA_87, mlKp.publicKey),
        ];
        const bundle = new KeyBundle(entries);
        return new PQKey(mlKp.secretKey, new Uint8Array(0), bundle, network, mlDsaSeed, null);
    }
    static fromSeeds(mlDsaSeed, slhDsaSeed, network = PQConstants.NETWORK_TESTNET) {
        if (mlDsaSeed.length !== MLDSA_SEED_BYTES)
            throw new Error(`ML-DSA seed must be ${MLDSA_SEED_BYTES} bytes`);
        // Match Java BC DigestRandomGenerator(SHA256) behavior:
        // seed → SHA256-DRBG → ξ → FIPS 204 ML-DSA.KeyGen
        const xi = sha256Drbg(mlDsaSeed, MLDSA_SEED_BYTES);
        const mlKp = ml_dsa87.keygen(xi);
        // seed → SHA256-DRBG → 96-byte expanded seed → FIPS 205 SLH-DSA.KeyGen
        const slhSeed = sha256Drbg(slhDsaSeed, SLHDSA_SEED_BYTES);
        const slhKp = slh_dsa_sha2_256s.keygen(slhSeed);
        const entries = [
            new KeyBundleEntry(PQConstants.ALG_ML_DSA_87, mlKp.publicKey),
            new KeyBundleEntry(PQConstants.ALG_SLH_DSA_SHA2_256S, slhKp.publicKey),
        ];
        const bundle = new KeyBundle(entries);
        return new PQKey(mlKp.secretKey, slhKp.secretKey, bundle, network, mlDsaSeed, slhDsaSeed);
    }
    /**
     * Imports a seed-based PQ key from hex, compatible with
     * {@link #getPrivateKeySeedAsHex()}: 64 hex chars (32-byte ML-DSA seed) for
     * ML-DSA-only keys, or 128 hex chars (64-byte dual seed) for dual keys.
     * Matches Java PQKey.fromPrivateKeyHex(String).
     */
    static fromPrivateKeyHex(hex, network = PQConstants.NETWORK_TESTNET) {
        const seed = Utils.HEX.decode(hex);
        if (seed.length === 64) {
            return PQKey.fromSeeds(seed.slice(0, 32), seed.slice(32, 64), network);
        }
        if (seed.length === 32) {
            return PQKey.fromMLDSA(seed, network);
        }
        throw new Error(`Expected 64 or 128 hex chars (32-byte ML-DSA-only or 64-byte dual seed), got ${hex.length}`);
    }
    static fromKeyMaterial(keyMaterial, network = PQConstants.NETWORK_TESTNET) {
        // 32 bytes → ML-DSA-87 only; 64+ bytes → dual (ML + SLH-DSA), matching
        // Java PQKey.fromPrivateKeyHex (32-byte ML-only / 64-byte dual seed).
        if (keyMaterial.length === MLDSA_SEED_BYTES) {
            return PQKey.fromMLDSA(keyMaterial, network);
        }
        if (keyMaterial.length < MLDSA_SEED_BYTES * 2)
            throw new Error('keyMaterial must be 32 bytes (ML-DSA only) or 64 bytes (dual)');
        const mlDsaSeed = keyMaterial.slice(0, MLDSA_SEED_BYTES);
        const slhDsaSeed = keyMaterial.slice(MLDSA_SEED_BYTES, MLDSA_SEED_BYTES * 2);
        return PQKey.fromSeeds(mlDsaSeed, slhDsaSeed, network);
    }
    static fromPublicOnly(arg, network = PQConstants.NETWORK_TESTNET) {
        if (arg instanceof KeyBundle) {
            return new PQKey(new Uint8Array(0), new Uint8Array(0), arg, network);
        }
        const pubBytes = arg;
        if (pubBytes.length < 2)
            throw new Error('invalid prefixed PQ public key bytes');
        const bundle = KeyBundle.deserialize(pubBytes.slice(1));
        return new PQKey(new Uint8Array(0), new Uint8Array(0), bundle, network);
    }
    /**
     * Creates a PQKey (public-only) from raw key bundle bytes,
     * matching Java PQKey.fromPublicOnlyBytes(byte[] keyBundleBytes).
     */
    static fromPublicOnlyBytes(keyBundleBytes, network = PQConstants.NETWORK_TESTNET) {
        const bundle = KeyBundle.deserialize(keyBundleBytes);
        return new PQKey(new Uint8Array(0), new Uint8Array(0), bundle, network);
    }
    static fromPrefixedPublicKey(pubBytes, network = PQConstants.NETWORK_TESTNET) {
        if (pubBytes.length < 2 || pubBytes[0] !== 0x05)
            throw new Error('invalid prefixed PQ public key bytes');
        return PQKey.fromPublicOnly(pubBytes, network);
    }
    getKeyBundle() {
        return this.keyBundle;
    }
    /** Prefixed public key (0x05 + bundle), matching Java getPublicKeyBytes(). */
    getPublicKeyBytes() {
        return this.getPrefixedPublicKeyBytes();
    }
    /** Raw key bundle bytes, matching Java getKeyBundleBytes(). */
    getKeyBundleBytes() {
        return this.keyBundle.serialize();
    }
    getPrefixedPublicKeyBytes() {
        const raw = this.keyBundle.serialize();
        const prefixed = new Uint8Array(1 + raw.length);
        prefixed[0] = 0x05;
        prefixed.set(raw, 1);
        return prefixed;
    }
    /** Alias for getPublicKeyBytes - matches ECKey API */
    getPubKey() {
        return this.getPublicKeyBytes();
    }
    /** Alias for getPublicKeyBytes */
    getPubKeyBytes() {
        return this.getPublicKeyBytes();
    }
    getPrivateKeyBytes() {
        const mlLen = this.mlDsaPrivateKey.length;
        const slLen = this.slhDsaPrivateKey.length;
        const result = new Uint8Array(4 + mlLen + 4 + slLen);
        const dv = new DataView(result.buffer);
        dv.setUint32(0, mlLen, false);
        result.set(this.mlDsaPrivateKey, 4);
        dv.setUint32(4 + mlLen, slLen, false);
        result.set(this.slhDsaPrivateKey, 8 + mlLen);
        return result;
    }
    static fromPrivateKey(encoded, network = PQConstants.NETWORK_TESTNET) {
        if (encoded.length < 8)
            throw new Error('invalid encoded private key');
        const dv = new DataView(encoded.buffer, encoded.byteOffset, encoded.byteLength);
        let offset = 0;
        const mlLen = dv.getUint32(offset, false);
        offset += 4;
        if (offset + mlLen > encoded.length)
            throw new Error('truncated ML-DSA private key');
        const mlPriv = encoded.slice(offset, offset + mlLen);
        offset += mlLen;
        const slLen = dv.getUint32(offset, false);
        offset += 4;
        const slPriv = offset + slLen <= encoded.length
            ? encoded.slice(offset, offset + slLen)
            : new Uint8Array(0);
        const mlPub = ml_dsa87.getPublicKey(mlPriv);
        const entries = [
            new KeyBundleEntry(PQConstants.ALG_ML_DSA_87, mlPub),
        ];
        if (slPriv.length > 0) {
            const slPub = slh_dsa_sha2_256s.getPublicKey(slPriv);
            entries.push(new KeyBundleEntry(PQConstants.ALG_SLH_DSA_SHA2_256S, slPub));
        }
        const bundle = new KeyBundle(entries);
        return new PQKey(mlPriv, slPriv, bundle, network);
    }
    getMLDSAPrivateKey() {
        return this.mlDsaPrivateKey;
    }
    getSLHDSAPrivateKey() {
        return this.slhDsaPrivateKey;
    }
    sign(data, includeSlhDsa = true) {
        const txHash = domainSeparatedHash(data.getBytes(), PQConstants.TX_DOMAIN);
        const mlMsg = domainSeparatedHash(txHash, PQConstants.MLDSA_SIG_DOMAIN);
        const mlSig = ml_dsa87.sign(mlMsg, this.mlDsaPrivateKey);
        // ML-DSA-87 is always included. SLH-DSA-SHA2-256s is only included when
        // this key holds an SLH-DSA private key (dual key), matching Java's
        // PQKey.sign(input, includeSlhDsa) behaviour.
        const entries = [
            new SignatureBundleEntry(PQConstants.ALG_ML_DSA_87, mlSig),
        ];
        if (includeSlhDsa && this.slhDsaPrivateKey.length > 0) {
            const slhMsg = domainSeparatedHash(txHash, PQConstants.SLHDSA_SIG_DOMAIN);
            const slhSig = slh_dsa_sha2_256s.sign(slhMsg, this.slhDsaPrivateKey);
            entries.push(new SignatureBundleEntry(PQConstants.ALG_SLH_DSA_SHA2_256S, slhSig));
        }
        return new SignatureBundle(entries);
    }
    /** Sign with optional decryption if encrypted */
    async signWithAesKey(data, aesKey) {
        if (this.isEncrypted()) {
            if (!aesKey) {
                throw new PQKey.MissingPrivateKeyException('Key is encrypted but no AES key provided');
            }
            const decrypted = await this.decrypt(aesKey);
            return decrypted.sign(data);
        }
        return this.sign(data);
    }
    isEncrypted() {
        return this.encryptedPrivateKey != null && this.encryptedPrivateKey.encryptedBytes.length > 0;
    }
    isWatching() {
        return !this.hasPrivateKey();
    }
    hasPrivateKey() {
        return this.mlDsaPrivateKey.length > 0;
    }
    async encrypt(keyCrypter, aesKey) {
        const secret = this.encodePrivateKeys();
        const enc = await keyCrypter.encrypt(secret, aesKey);
        const result = PQKey.fromPublicOnly(this.getPublicKeyBytes(), this.network);
        result.encryptedPrivateKey = enc;
        result.keyCrypter = keyCrypter;
        result.creationTimeSeconds = this.creationTimeSeconds;
        return result;
    }
    async decrypt(keyCrypterOrKey, aesKey) {
        let crypter;
        let key;
        if (aesKey !== undefined) {
            crypter = keyCrypterOrKey;
            key = aesKey;
        }
        else {
            if (!this.keyCrypter)
                throw new Error('Key is not encrypted or no key crypter available');
            crypter = this.keyCrypter;
            key = keyCrypterOrKey;
        }
        if (!this.encryptedPrivateKey)
            throw new Error('Key is not encrypted');
        const decrypted = await crypter.decrypt(this.encryptedPrivateKey, key);
        const decoded = PQKey.decodePrivateKeys(decrypted);
        const result = PQKey.fromPrivateKey(decoded, this.network);
        result.creationTimeSeconds = this.creationTimeSeconds;
        return result;
    }
    toAddress() {
        // Matches Java PQKey.toAddress: the suite depends on whether the key
        // bundle holds an SLH-DSA entry (dual) or is ML-DSA-87 only.
        const suite = this.keyBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S) != null
            ? PQConstants.SUITE_CAT5_DUAL_1
            : PQConstants.SUITE_ML_DSA_ONLY;
        return PQAddress.fromKeyBundle(this.network, suite, this.keyBundle);
    }
    /** Convenience method matching ECKey's toAddress(params) pattern */
    toAddressWithParams(params) {
        return this.toAddress();
    }
    /** Matches Java PQKey.toAddressString(params), which returns the PQ address hex. */
    toAddressString(params) {
        return this.toAddress().toHex();
    }
    /**
     * Returns the compact seed-based private key in hex, compatible with
     * {@link #fromPrivateKeyHex(String)}: 64 hex chars (32-byte ML-DSA seed) for
     * ML-DSA-only keys, or 128 hex chars (64-byte dual seed) for dual keys. This
     * is the WIF-equivalent "PQ key file" for backup/import. Returns {@code null}
     * for public-only or bundle-imported keys that carry no seed. Matches Java
     * PQKey.getPrivateKeySeedAsHex().
     */
    getPrivateKeySeedAsHex() {
        if (this.mlDsaSeed === null)
            return null;
        if (this.slhDsaSeed === null)
            return Utils.HEX.encode(this.mlDsaSeed);
        const combined = new Uint8Array(64);
        combined.set(this.mlDsaSeed, 0);
        combined.set(this.slhDsaSeed, 32);
        return Utils.HEX.encode(combined);
    }
    toAddressHex() {
        return this.toAddress().toHex();
    }
    getPrivateKeyHex() {
        return Utils.HEX.encode(this.getPrivateKeyBytes());
    }
    getPublicKeyAsHex() {
        // Matches Java PQKey.getPublicKeyAsHex() which returns the prefixed
        // (0x05 + bundle) public key.
        return Utils.HEX.encode(this.getPrefixedPublicKeyBytes());
    }
    /** Returns RIPE160(SHA256(pubKey)) - matches ECKey.getPubKeyHash() */
    getPubKeyHash() {
        return Utils.sha256hash160(this.getPrefixedPublicKeyBytes());
    }
    /** Format key information for display */
    formatKeyWithAddress(includePrivateKeys, builder) {
        builder.push(`  addr:${this.toAddress().toHex()}`);
        builder.push(`  hash160:${Utils.HEX.encode(this.getPubKeyHash())}`);
        builder.push('\n');
    }
    getCreationTimeSeconds() { return this.creationTimeSeconds; }
    setCreationTimeSeconds(t) { this.creationTimeSeconds = t; }
    getKeyCrypter() { return this.keyCrypter; }
    getEncryptedData() { return this.encryptedPrivateKey; }
    getEncryptionType() {
        return this.keyCrypter ? this.keyCrypter.getUnderstoodEncryptionType() : EncryptionType.UNENCRYPTED;
    }
    getSecretBytes() {
        return this.hasPrivateKey() ? this.encodePrivateKeys() : null;
    }
    /** ECKey-compat: returns empty - PQKey doesn't support this */
    getPrivKeyBytes() {
        return this.encodePrivateKeys();
    }
    encodePrivateKeys() {
        const mlBytes = this.mlDsaPrivateKey;
        const slhBytes = this.slhDsaPrivateKey;
        const result = new Uint8Array(4 + mlBytes.length + 4 + slhBytes.length);
        const dv = new DataView(result.buffer);
        dv.setUint32(0, mlBytes.length, false);
        result.set(mlBytes, 4);
        dv.setUint32(4 + mlBytes.length, slhBytes.length, false);
        result.set(slhBytes, 8 + mlBytes.length);
        return result;
    }
    static decodePrivateKeys(data) {
        return data;
    }
    static verify(data, sigBundle, pubBytes) {
        // Accept both prefixed (0x05 + bundle) and raw (bundle) public key bytes
        const bundleBytes = (pubBytes.length > 0 && pubBytes[0] === 0x05) ? pubBytes.slice(1) : pubBytes;
        const bundle = KeyBundle.deserialize(bundleBytes);
        return PQKey.verifyWithBundle(data, sigBundle, bundle);
    }
    static verifyWithBundle(data, sigBundle, keyBundle) {
        const txHash = domainSeparatedHash(data.getBytes(), PQConstants.TX_DOMAIN);
        const mlMsg = domainSeparatedHash(txHash, PQConstants.MLDSA_SIG_DOMAIN);
        // ML-DSA-87 is always required (matches Java PQScriptUtils.verifyPQ).
        const mlEntry = keyBundle.getEntry(PQConstants.ALG_ML_DSA_87);
        const mlSigEntry = sigBundle.getEntry(PQConstants.ALG_ML_DSA_87);
        if (!mlEntry || !mlSigEntry)
            return false;
        try {
            if (!ml_dsa87.verify(mlSigEntry.signature, mlMsg, mlEntry.publicKey))
                return false;
            // SLH-DSA-SHA2-256s is required only if the key bundle holds an SLH-DSA
            // entry (dual key); absent for ML-DSA-87-only keys.
            const slhEntry = keyBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
            if (slhEntry) {
                const slhMsg = domainSeparatedHash(txHash, PQConstants.SLHDSA_SIG_DOMAIN);
                const slhSigEntry = sigBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
                if (!slhSigEntry)
                    return false;
                if (!slh_dsa_sha2_256s.verify(slhSigEntry.signature, slhMsg, slhEntry.publicKey))
                    return false;
            }
            return true;
        }
        catch {
            return false;
        }
    }
    equals(other) {
        const b1 = this.getPublicKeyBytes();
        const b2 = other.getPublicKeyBytes();
        if (b1.length !== b2.length)
            return false;
        for (let i = 0; i < b1.length; i++) {
            if (b1[i] !== b2[i])
                return false;
        }
        return true;
    }
    static createNewKey(compressed) {
        return PQKey.createNew();
    }
}
PQKey.PUBKEY_COMPARATOR = (k1, k2) => {
    const b1 = k1.getPublicKeyBytes();
    const b2 = k2.getPublicKeyBytes();
    const len = Math.min(b1.length, b2.length);
    for (let i = 0; i < len; i++) {
        const cmp = (b1[i] & 0xFF) - (b2[i] & 0xFF);
        if (cmp !== 0)
            return cmp;
    }
    return b1.length - b2.length;
};
PQKey.AGE_COMPARATOR = (k1, k2) => {
    return k1.creationTimeSeconds - k2.creationTimeSeconds;
};
(function (PQKey) {
    class MissingPrivateKeyException extends Error {
        constructor(message) {
            super(message ?? 'Private key missing');
            this.name = 'MissingPrivateKeyException';
        }
    }
    PQKey.MissingPrivateKeyException = MissingPrivateKeyException;
    class KeyIsEncryptedException extends MissingPrivateKeyException {
        constructor(message) {
            super(message ?? 'Key is encrypted');
            this.name = 'KeyIsEncryptedException';
        }
    }
    PQKey.KeyIsEncryptedException = KeyIsEncryptedException;
})(PQKey || (PQKey = {}));
function domainSeparatedHash(data, domain) {
    const domainBytes = new TextEncoder().encode(domain);
    const combined = new Uint8Array(domainBytes.length + data.length);
    combined.set(domainBytes);
    combined.set(data, domainBytes.length);
    return Sha256Hash.hash(combined);
}
