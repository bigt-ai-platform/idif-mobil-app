import secp256k1 from 'secp256k1';
import { ECPoint } from './ECPoint.js';
import { ECDSASignature } from './ECDSASignature.js';
import { TransactionSignature } from '../crypto/TransactionSignature.js';
import { Address } from './Address.js';
import { Sha256Hash } from './Sha256Hash.js';
import { KeyCrypterException } from '../crypto/KeyCrypter.js';
import { EncryptionType } from '../crypto/EncryptableItem.js';
import { DumpedPrivateKey } from './DumpedPrivateKey.js';
import { Utils } from '../utils/Utils.js';
/**
 * The type of key material backing a {@link Key}. EC keys are legacy
 * ECDSA/secp256k1; PQ keys are post-quantum (ML-DSA-87 / SLH-DSA).
 */
export var KeyType;
(function (KeyType) {
    KeyType["EC"] = "EC";
    KeyType["PQ"] = "PQ";
})(KeyType || (KeyType = {}));
/**
 * The order of the secp256k1 curve.
 */
const CURVE_N = BigInt('0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141');
/**
 * Represents a legacy elliptic curve (secp256k1/ECDSA) public and (optionally) private key.
 * Re-introduced alongside {@link PQKey} so legacy addresses can be spent (migrating funds to PQ).
 * This is the TypeScript port of {@link net.bigt-ai.core.ECKey}.
 */
export class ECKey {
    constructor(...args) {
        this.pubKeyHash = null;
        this.creationTimeSeconds = Utils.currentTimeSeconds();
        this.keyCrypter = null;
        this.encryptedPrivateKey = null;
        if (args.length === 0) {
            const randomBytes = new Uint8Array(32);
            if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
                crypto.getRandomValues(randomBytes);
            }
            else {
                for (let i = 0; i < 32; i++) {
                    randomBytes[i] = Math.floor(Math.random() * 256);
                }
            }
            const privKey = ECKey.bytesToBigInteger(randomBytes) % (CURVE_N - 1n);
            this.priv = privKey + 1n;
            this.pub = ECKey.publicPointFromPrivate(this.priv);
        }
        else {
            const [priv, pub, compressed = true] = args;
            if (priv !== null && (priv === 0n || priv === 1n)) {
                throw new Error('Private key must not be 0 or 1');
            }
            this.priv = priv;
            this.pub = pub;
            if (pub) {
                pub.setCompressed(compressed);
            }
        }
    }
    getKeyType() {
        return KeyType.EC;
    }
    /** Generates an entirely new keypair (compressed public key). */
    static createNew() {
        return new ECKey();
    }
    /** Legacy alias for {@link #createNew()}. */
    static createNewKey(compressed = true) {
        const key = new ECKey();
        if (!compressed) {
            return key.decompress();
        }
        return key;
    }
    /** Converts a private key (as 32-byte big-endian bytes) to an ECKey. */
    static fromPrivateByte(privKeyBytes) {
        return ECKey.fromPrivate(ECKey.bytesToBigInteger(privKeyBytes), true);
    }
    /** Converts a private key (as hex string) to an ECKey. */
    static fromPrivateString(privKey) {
        return ECKey.fromPrivateByte(Utils.HEX.decode(privKey));
    }
    static fromPrivate(privKey, compressed = true) {
        let priv;
        if (typeof privKey === 'bigint') {
            priv = privKey;
        }
        else {
            if (privKey.length === 0)
                throw new Error('Private key bytes are empty');
            priv = ECKey.bytesToBigInteger(privKey);
        }
        const pubPoint = ECKey.publicPointFromPrivate(priv);
        return new ECKey(priv, pubPoint, compressed);
    }
    static fromPrivateAndPrecalculatedPublic(priv, pub) {
        if (typeof priv === 'bigint') {
            return new ECKey(priv, pub);
        }
        if (priv.length === 0)
            throw new Error('Private key bytes are empty');
        const pubPoint = pub instanceof ECPoint ? pub : ECPoint.decodePoint(pub);
        return new ECKey(ECKey.bytesToBigInteger(priv), pubPoint);
    }
    static fromPublicOnly(pubKeyBytesOrPoint, compressed = true) {
        if (pubKeyBytesOrPoint instanceof ECPoint) {
            return new ECKey(null, pubKeyBytesOrPoint, pubKeyBytesOrPoint.isCompressed());
        }
        const pubPoint = ECPoint.decodePoint(pubKeyBytesOrPoint);
        return new ECKey(null, pubPoint, compressed);
    }
    /** Legacy alias for {@link #fromPublicOnly(Uint8Array, boolean)}. */
    static fromPublic(pubKeyBytes, compressed = true) {
        return ECKey.fromPublicOnly(pubKeyBytes, compressed);
    }
    /** Creates a public-only key carrying an encrypted private key. */
    static fromEncrypted(encryptedPrivateKey, keyCrypter, pubKey) {
        const key = ECKey.fromPublicOnly(pubKey);
        key.encryptedPrivateKey = encryptedPrivateKey;
        key.keyCrypter = keyCrypter;
        return key;
    }
    /** Derives the public point for the given private key. */
    static publicPointFromPrivate(privKey) {
        if (privKey < 1n || privKey >= CURVE_N) {
            throw new Error('invalid private key: out of range [1..N-1]');
        }
        const privKeyBytes = ECKey.bigIntToBytes(privKey, 32);
        const pubKey = secp256k1.publicKeyCreate(privKeyBytes, true);
        return ECPoint.decodePoint(new Uint8Array(pubKey));
    }
    /** Returns the compressed public key bytes derived from the given private key. */
    static publicKeyFromPrivate(privKey, compressed) {
        return ECKey.publicPointFromPrivate(privKey).encode(compressed);
    }
    /** Imports a private key from its WIF (base58) representation. */
    static fromWIF(params, wif) {
        return DumpedPrivateKey.fromBase58(params, wif).getKey();
    }
    /** Converts a bigint to a fixed-size big-endian byte array. */
    static bigIntToBytes(bi, length = 32) {
        let hex = bi.toString(16);
        hex = hex.padStart(length * 2, '0');
        if (hex.length > length * 2) {
            hex = hex.substring(hex.length - length * 2);
        }
        return Uint8Array.from(hex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)));
    }
    /** Converts an unsigned big-endian byte array to a bigint. */
    static bytesToBigInteger(bytes) {
        let result = 0n;
        for (let i = 0; i < bytes.length; i++) {
            result = (result << 8n) + BigInt(bytes[i] & 0xFF);
        }
        return result;
    }
    /** True if the given pubkey bytes have canonical SEC1 encoding. */
    static isPubKeyCanonical(pubkey) {
        if (pubkey.length < 33)
            return false;
        if (pubkey[0] === 0x04) {
            return pubkey.length === 65;
        }
        else if (pubkey[0] === 0x02 || pubkey[0] === 0x03) {
            return pubkey.length === 33;
        }
        return false;
    }
    static verify(data, signature, pub) {
        try {
            let r;
            let s;
            if (signature instanceof TransactionSignature) {
                r = signature.r;
                s = signature.s;
            }
            else {
                const sig = TransactionSignature.decodeFromBitcoin(signature, false, false);
                r = sig.r;
                s = sig.s;
            }
            return secp256k1.ecdsaVerify(ECKey.compactSignature(r, s), data, pub);
        }
        catch {
            return false;
        }
    }
    getPubKeyHash() {
        if (this.pubKeyHash === null) {
            this.pubKeyHash = Utils.sha256hash160(this.getPubKeyBytes());
        }
        return this.pubKeyHash;
    }
    getPubKey() {
        return this.getPubKeyBytes();
    }
    getPubKeyBytes() {
        return this.getPublicKeyBytes();
    }
    getPublicKeyBytes() {
        if (!this.pub) {
            throw new Error('Public key is not available');
        }
        return this.pub.encode(this.isCompressed());
    }
    getPublicKeyAsHex() {
        return Utils.HEX.encode(this.getPubKeyBytes());
    }
    getPubKeyPoint() {
        return this.pub;
    }
    getPrivKey() {
        if (this.priv === null) {
            throw new ECKey.MissingPrivateKeyException();
        }
        return this.priv;
    }
    getPrivKeyBytes() {
        return ECKey.bigIntToBytes(this.getPrivKey(), 32);
    }
    getPrivateKeyAsHex() {
        return Utils.HEX.encode(this.getPrivKeyBytes());
    }
    isCompressed() {
        return this.pub?.isCompressed() ?? true;
    }
    /** Returns a copy of this key, but with the public point in uncompressed form. */
    decompress() {
        if (!this.pub || !this.isCompressed())
            return this;
        const newPub = this.pub.decompress();
        return new ECKey(this.priv, newPub, false);
    }
    isPubKeyOnly() {
        return this.priv === null;
    }
    hasPrivKey() {
        return this.priv !== null;
    }
    hasPrivateKey() {
        return this.hasPrivKey();
    }
    isWatching() {
        return this.isPubKeyOnly() && !this.isEncrypted();
    }
    /** Signs the given hash and returns a canonicalised TransactionSignature (SIGHASH_ALL). */
    sign(data) {
        if (this.isEncrypted()) {
            throw new ECKey.KeyIsEncryptedException();
        }
        if (this.priv === null) {
            throw new ECKey.MissingPrivateKeyException();
        }
        return this.doSign(data, this.priv);
    }
    /** Sign with optional decryption if the key is encrypted. */
    async signWithAesKey(data, aesKey) {
        if (this.isEncrypted()) {
            if (!aesKey) {
                throw new ECKey.MissingPrivateKeyException('Key is encrypted but no AES key provided');
            }
            const decrypted = await this.decrypt(aesKey);
            return decrypted.sign(data);
        }
        return this.sign(data);
    }
    /** Low-level signing: RFC6979 deterministic ECDSA over secp256k1, then canonicalised. */
    doSign(data, privateKeyForSigning) {
        const privBytes = ECKey.bigIntToBytes(privateKeyForSigning, 32);
        const sigObj = secp256k1.ecdsaSign(data.getBytes(), privBytes);
        const r = ECKey.bytesToBigInteger(sigObj.signature.subarray(0, 32));
        const s = ECKey.bytesToBigInteger(sigObj.signature.subarray(32, 64));
        return new TransactionSignature(r, s).toCanonicalised();
    }
    verify(hashOrSigHash, signature) {
        const data = hashOrSigHash instanceof Sha256Hash ? hashOrSigHash.getBytes() : hashOrSigHash;
        const pub = this.getPubKey();
        if (signature instanceof TransactionSignature) {
            return ECKey.verify(data, signature, pub);
        }
        return ECKey.verify(data, signature, pub);
    }
    /** Returns the legacy base58 address (hash160) corresponding to the public part of this key. */
    toAddress(params) {
        return Address.fromP2PKH(params, new Uint8Array(this.getPubKeyHash()));
    }
    /** Alias for {@link #toAddress(NetworkParameters)}, matching the PQKey API. */
    toAddressWithParams(params) {
        return this.toAddress(params);
    }
    toAddressString(params) {
        return this.toAddress(params).toBase58();
    }
    async encrypt(keyCrypter, aesKey) {
        if (this.priv === null) {
            throw new ECKey.MissingPrivateKeyException('Private key is not available for encryption');
        }
        const encryptedPrivateKey = await keyCrypter.encrypt(this.getPrivKeyBytes(), aesKey);
        const result = ECKey.fromPublicOnly(this.getPubKey(), this.isCompressed());
        result.encryptedPrivateKey = encryptedPrivateKey;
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
        if (this.keyCrypter && !this.keyCrypter.equals(crypter)) {
            throw new KeyCrypterException('The keyCrypter being used to decrypt the key is different to the one that was used to encrypt it');
        }
        const decrypted = await crypter.decrypt(this.encryptedPrivateKey, key);
        const result = ECKey.fromPrivate(decrypted, this.isCompressed());
        if (!Utils.arraysEqual(result.getPubKey(), this.getPubKey())) {
            throw new KeyCrypterException('Provided AES key is wrong');
        }
        result.creationTimeSeconds = this.creationTimeSeconds;
        return result;
    }
    /** Decrypts the key if it is encrypted and an AES key is supplied; otherwise returns this. */
    async maybeDecrypt(aesKey) {
        return this.isEncrypted() && aesKey != null ? this.decrypt(aesKey) : this;
    }
    isEncrypted() {
        return this.keyCrypter !== null && this.encryptedPrivateKey !== null && this.encryptedPrivateKey.encryptedBytes.length > 0;
    }
    getEncryptionType() {
        return this.keyCrypter !== null ? this.keyCrypter.getUnderstoodEncryptionType() : EncryptionType.UNENCRYPTED;
    }
    getEncryptedData() {
        return this.encryptedPrivateKey;
    }
    getEncryptedPrivateKey() {
        return this.encryptedPrivateKey;
    }
    getKeyCrypter() {
        return this.keyCrypter;
    }
    getSecretBytes() {
        return this.hasPrivKey() ? this.getPrivKeyBytes() : null;
    }
    getCreationTimeSeconds() {
        return this.creationTimeSeconds;
    }
    setCreationTimeSeconds(newCreationTimeSeconds) {
        if (newCreationTimeSeconds < 0) {
            throw new Error('Cannot set creation time to negative value: ' + newCreationTimeSeconds);
        }
        this.creationTimeSeconds = newCreationTimeSeconds;
    }
    /** Exports the private key in WIF (Wallet Import Format, base58). */
    getPrivateKeyEncoded(params) {
        return DumpedPrivateKey.encodePrivateKey(params, this.getPrivKeyBytes(), this.isCompressed());
    }
    getPrivateKeyAsWiF(params) {
        return this.getPrivateKeyEncoded(params).toString();
    }
    equals(other) {
        if (this === other)
            return true;
        if (other === null || !(other instanceof ECKey))
            return false;
        return this.priv === other.priv
            && (this.pub === null || other.pub === null || this.pub.equals(other.pub))
            && this.creationTimeSeconds === other.creationTimeSeconds
            && this.keyCrypter === other.keyCrypter
            && ((this.encryptedPrivateKey === null && other.encryptedPrivateKey === null)
                || (this.encryptedPrivateKey !== null && other.encryptedPrivateKey !== null && this.encryptedPrivateKey.equals(other.encryptedPrivateKey)));
    }
    hashCode() {
        const bits = this.getPubKey();
        return ((bits[0] & 0xFF) << 24) | ((bits[1] & 0xFF) << 16) | ((bits[2] & 0xFF) << 8) | (bits[3] & 0xFF);
    }
    toString() {
        return `ECKey{pub=${this.getPublicKeyAsHex().substring(0, 16)}... hasPriv=${this.hasPrivKey()}}`;
    }
    formatKeyWithAddress(includePrivateKeys, builder, params) {
        const address = params ? this.toAddress(params) : null;
        if (address) {
            builder.push(`  addr:${address.toString()}`);
        }
        builder.push(`  hash160:${Utils.HEX.encode(this.getPubKeyHash())}`);
        if (this.creationTimeSeconds > 0) {
            builder.push(`  creationTimeSeconds:${this.creationTimeSeconds}`);
        }
        builder.push('\n');
        if (includePrivateKeys) {
            builder.push(`  priv HEX:${this.getPrivateKeyAsHex()}`);
            builder.push('\n');
        }
    }
    static compactSignature(r, s) {
        const compact = new Uint8Array(64);
        compact.set(ECKey.bigIntToBytes(r, 32), 0);
        compact.set(ECKey.bigIntToBytes(s, 32), 32);
        return compact;
    }
}
/** Sorts oldest keys first, newest last. */
ECKey.AGE_COMPARATOR = (k1, k2) => {
    return k1.creationTimeSeconds - k2.creationTimeSeconds;
};
/** Compares pub key bytes lexicographically. */
ECKey.PUBKEY_COMPARATOR = (k1, k2) => {
    const b1 = k1.getPubKey();
    const b2 = k2.getPubKey();
    const len = Math.min(b1.length, b2.length);
    for (let i = 0; i < len; i++) {
        const cmp = (b1[i] & 0xFF) - (b2[i] & 0xFF);
        if (cmp !== 0)
            return cmp;
    }
    return b1.length - b2.length;
};
/** The half order of the secp256k1 curve, used for canonicalising the S value. */
ECKey.HALF_CURVE_ORDER = CURVE_N >> 1n;
(function (ECKey) {
    class MissingPrivateKeyException extends Error {
        constructor(message) {
            super(message ?? 'Private key is missing');
            this.name = 'MissingPrivateKeyException';
            Object.setPrototypeOf(this, MissingPrivateKeyException.prototype);
        }
    }
    ECKey.MissingPrivateKeyException = MissingPrivateKeyException;
    class KeyIsEncryptedException extends MissingPrivateKeyException {
        constructor(message) {
            super(message ?? 'Key is encrypted');
            this.name = 'KeyIsEncryptedException';
            Object.setPrototypeOf(this, KeyIsEncryptedException.prototype);
        }
    }
    ECKey.KeyIsEncryptedException = KeyIsEncryptedException;
})(ECKey || (ECKey = {}));
export { ECDSASignature };
