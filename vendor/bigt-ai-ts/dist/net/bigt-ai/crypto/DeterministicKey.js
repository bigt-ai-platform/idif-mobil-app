import { PQKey } from './pq/PQKey.js';
import { ChildNumber } from './ChildNumber.js';
import { ECPoint } from '../core/ECPoint.js';
import { Sha256Hash } from '../core/Sha256Hash.js';
import { HDKeyDerivation } from './HDKeyDerivation.js';
import { Utils } from '../utils/Utils.js';
import { Base58 } from '../utils/Base58.js';
import { HDUtils } from './HDUtils.js';
import { MissingPrivateKeyException } from './MissingPrivateKeyException.js';
import { SignatureBundle, SignatureBundleEntry } from './pq/SignatureBundle.js';
import { PQConstants } from './pq/PQConstants.js';
import { TransactionSignature } from './TransactionSignature.js';
import { KeyType } from '../core/ECKey.js';
import { Address } from '../core/Address.js';
export class DeterministicKey extends PQKey {
    static bytesEqual(a, b) {
        if (a.length !== b.length)
            return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i])
                return false;
        }
        return true;
    }
    static bigIntegerToBytes(bi, length = 32) {
        const bytes = new Uint8Array(length);
        let value = bi;
        for (let i = length - 1; i >= 0 && value > 0n; i--) {
            bytes[i] = Number(value & 0xffn);
            value = value >> 8n;
        }
        return bytes;
    }
    constructor(childNumberPath, chainCode, publicAsPoint, priv, parent, depth, parentFingerprint, keyCrypter, encryptedPrivateKey) {
        super();
        if (chainCode.length !== 32)
            throw new Error('Chain code must be 32 bytes');
        this.parent = parent;
        this.childNumberPath = [...childNumberPath];
        this.chainCode = new Uint8Array(chainCode);
        this.depth = depth ?? (parent ? parent.depth + 1 : 0);
        this.parentFingerprint = parentFingerprint ?? (parent ? parent.getFingerprint() : 0);
        this._priv = priv;
        this._pub = priv !== null ? ECPoint.fromPrivate(priv) : publicAsPoint;
        if (keyCrypter && encryptedPrivateKey) {
            this.keyCrypter = keyCrypter;
            this.encryptedPrivateKey = encryptedPrivateKey;
        }
    }
    get priv() { return this._priv; }
    get pub() { return this._pub; }
    static fromOtherKey(keyToClone, newParent) {
        const newKey = new DeterministicKey(keyToClone.childNumberPath, keyToClone.chainCode, keyToClone._pub, keyToClone._priv, newParent, keyToClone.childNumberPath.length, newParent.getFingerprint(), keyToClone.keyCrypter || undefined, keyToClone.encryptedPrivateKey || undefined);
        newKey.setCreationTimeSeconds(keyToClone.getCreationTimeSeconds());
        return newKey;
    }
    getPath() {
        return [...this.childNumberPath];
    }
    getPathAsString() {
        return HDUtils.formatPath(this.getPath());
    }
    getDepth() {
        return this.depth;
    }
    getChildNumber() {
        return this.childNumberPath.length === 0 ?
            ChildNumber.ZERO :
            this.childNumberPath[this.childNumberPath.length - 1];
    }
    getChainCode() {
        return new Uint8Array(this.chainCode);
    }
    getIdentifier() {
        return Utils.sha256hash160(this.getPubKeyBytes());
    }
    getFingerprint() {
        const identifier = this.getIdentifier();
        return new DataView(identifier.buffer, identifier.byteOffset, identifier.byteLength).getUint32(0, false);
    }
    getParent() {
        return this.parent;
    }
    getParentFingerprint() {
        return this.parentFingerprint;
    }
    getPrivKeyBytes33() {
        const privBytes = this.getPrivKeyBytes();
        if (!privBytes)
            throw new Error("Private key bytes are missing.");
        const bytes33 = new Uint8Array(33);
        bytes33.set(privBytes, 33 - privBytes.length);
        return bytes33;
    }
    dropPrivateBytes() {
        if (this.isPubKeyOnly())
            return this;
        return new DeterministicKey(this.getPath(), this.getChainCode(), this._pub, null, this.parent);
    }
    dropParent() {
        const key = new DeterministicKey(this.getPath(), this.getChainCode(), this._pub, this._priv, null);
        key.parentFingerprint = this.parentFingerprint;
        return key;
    }
    static addChecksum(input) {
        const checksummed = new Uint8Array(input.length + 4);
        checksummed.set(input, 0);
        const checksum = Sha256Hash.hashTwice(new Uint8Array(input));
        checksummed.set(checksum.slice(0, 4), input.length);
        return checksummed;
    }
    async encryptDeterministic(keyCrypter, aesKey, newParent = null) {
        if (newParent !== null) {
            if (!newParent.isEncrypted()) {
                throw new Error("New parent must be encrypted.");
            }
        }
        const privKeyBytes = this.getPrivKeyBytes();
        if (!privKeyBytes)
            throw new Error("Private key is not available");
        const encryptedPrivateKey = await keyCrypter.encrypt(privKeyBytes, aesKey);
        const key = new DeterministicKey(this.childNumberPath, this.chainCode, this._pub, null, newParent, undefined, undefined, keyCrypter, encryptedPrivateKey);
        if (!newParent) {
            key.setCreationTimeSeconds(this.getCreationTimeSeconds());
        }
        return key;
    }
    async encrypt(keyCrypter, aesKey) {
        return this.encryptDeterministic(keyCrypter, aesKey);
    }
    isPubKeyOnly() {
        return this._priv === null && (this.parent === null || this.parent.isPubKeyOnly());
    }
    hasPrivKey() {
        return this.findParentWithPrivKey() !== null;
    }
    getPubKeyPoint() {
        return this._pub;
    }
    getPrivKeyBytes() {
        if (this._priv === null)
            return null;
        return DeterministicKey.bigIntegerToBytes(this._priv, 32);
    }
    getPrivKey() {
        const key = this.findOrDerivePrivateKey();
        if (key === null) {
            throw new Error("Private key bytes not available");
        }
        return key;
    }
    getPubKey() {
        return this.getPubKeyBytes();
    }
    getPubKeyBytes() {
        if (!this._pub)
            throw new Error("Public key not available");
        return this._pub.encode(true);
    }
    getPublicKeyBytes() {
        return this.getPubKeyBytes();
    }
    getKeyType() {
        return KeyType.EC;
    }
    getPublicKeyAsHex() {
        return Utils.HEX.encode(this.getPubKey());
    }
    toAddressString(params) {
        return Address.fromP2PKH(params, this.getPubKeyHash()).toBase58();
    }
    /**
     * Signs the given hash with this key's ECDSA private key, returning a
     * TransactionSignature. Supports encrypted keys when an AES key is supplied.
     */
    async ecSign(input, aesKey) {
        if (this.isEncrypted()) {
            if (!aesKey) {
                throw new MissingPrivateKeyException('AES key required for encrypted key');
            }
            const decrypted = await this.decrypt(aesKey);
            return decrypted.ecSign(input, null);
        }
        const privateKey = this.findOrDerivePrivateKey();
        if (privateKey === null) {
            throw new MissingPrivateKeyException();
        }
        const privBytes = DeterministicKey.bigIntegerToBytes(privateKey, 32);
        const secp256k1 = require('secp256k1');
        const { signature } = secp256k1.ecdsaSign(input.getBytes(), privBytes);
        const r = BigInt('0x' + Utils.HEX.encode(signature.subarray(0, 32)));
        const s = BigInt('0x' + Utils.HEX.encode(signature.subarray(32, 64)));
        return new TransactionSignature(r, s).toCanonicalised();
    }
    getSecretBytes() {
        return this._priv ? this.getPrivKeyBytes() : null;
    }
    getPubKeyHash() {
        return Utils.sha256hash160(this.getPubKeyBytes());
    }
    isEncrypted() {
        return this._priv === null && (this.encryptedPrivateKey !== null || !!this.parent?.isEncrypted());
    }
    getKeyCrypter() {
        if (this.keyCrypter) {
            return this.keyCrypter;
        }
        else if (this.parent) {
            return this.parent.getKeyCrypter();
        }
        else {
            return null;
        }
    }
    sign(data) {
        const privateKey = this.findOrDerivePrivateKey();
        if (privateKey === null) {
            throw new MissingPrivateKeyException();
        }
        const privBytes = DeterministicKey.bigIntegerToBytes(privateKey, 32);
        const secp256k1 = require('secp256k1');
        const { signature } = secp256k1.ecdsaSign(data.getBytes(), privBytes);
        const derBytes = secp256k1.signatureExport(signature);
        const entry = new SignatureBundleEntry(PQConstants.ALG_ML_DSA_87, new Uint8Array(derBytes));
        return new SignatureBundle([entry]);
    }
    async signWithAesKey(data, aesKey) {
        if (this.isEncrypted()) {
            if (!aesKey) {
                throw new MissingPrivateKeyException('Key is encrypted but no AES key provided');
            }
            const decrypted = await this.decrypt(this.getKeyCrypter(), aesKey);
            if (decrypted instanceof DeterministicKey) {
                return decrypted.signWithAesKey(data, null);
            }
            return decrypted.signWithAesKey(data, null);
        }
        return Promise.resolve(this.sign(data));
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
        return this.decryptDeterministic(crypter, key);
    }
    async decryptDeterministic(keyCrypter, aesKey) {
        if (this.keyCrypter && !this.keyCrypter.equals(keyCrypter)) {
            throw new Error("The keyCrypter being used to decrypt the key is different to the one that was used to encrypt it");
        }
        const privKey = await this.findOrDeriveEncryptedPrivateKey(keyCrypter, aesKey);
        const key = new DeterministicKey(this.childNumberPath, this.chainCode, null, privKey, this.parent);
        if (key._pub && this._pub && !key._pub.equals(this._pub)) {
            throw new Error("Provided AES key is wrong");
        }
        if (this.parent === null) {
            key.setCreationTimeSeconds(this.getCreationTimeSeconds());
        }
        return key;
    }
    async findOrDeriveEncryptedPrivateKey(keyCrypter, aesKey) {
        if (this.encryptedPrivateKey !== null) {
            const decrypted = await keyCrypter.decrypt(this.encryptedPrivateKey, aesKey);
            return BigInt('0x' + Utils.HEX.encode(decrypted));
        }
        let cursor = this.parent;
        while (cursor !== null) {
            if (cursor.encryptedPrivateKey !== null)
                break;
            cursor = cursor.parent;
        }
        if (cursor === null) {
            throw new Error("Neither this key nor its parents have an encrypted private key");
        }
        const parentalPrivateKeyBytes = await keyCrypter.decrypt(cursor.encryptedPrivateKey, aesKey);
        return this.derivePrivateKeyDownwards(cursor, parentalPrivateKeyBytes);
    }
    findParentWithPrivKey() {
        let cursor = this;
        while (cursor !== null) {
            if (cursor._priv !== null)
                break;
            cursor = cursor.parent;
        }
        return cursor;
    }
    findOrDerivePrivateKey() {
        const cursor = this.findParentWithPrivKey();
        if (cursor === null) {
            return null;
        }
        if (cursor === this) {
            return this._priv;
        }
        return this.derivePrivateKeyDownwards(cursor, DeterministicKey.bigIntegerToBytes(cursor._priv, 32));
    }
    derivePrivateKeyDownwards(cursor, parentalPrivateKeyBytes) {
        const parentalPrivateKey = BigInt('0x' + Utils.HEX.encode(parentalPrivateKeyBytes));
        const downCursor = new DeterministicKey(cursor.childNumberPath, cursor.chainCode, null, parentalPrivateKey, cursor.parent);
        const path = this.childNumberPath.slice(cursor.getPath().length);
        let currentKey = downCursor;
        for (const num of path) {
            currentKey = HDKeyDerivation.deriveChildKey(currentKey, num);
        }
        if (!currentKey._pub?.equals(this._pub)) {
            throw new Error("Could not decrypt bytes");
        }
        return currentKey._priv;
    }
    derive(child) {
        return HDKeyDerivation.deriveChildKey(this, new ChildNumber(child, true));
    }
    serializePublic(params) {
        return this.serialize(params, true);
    }
    serializePrivate(params) {
        return this.serialize(params, false);
    }
    serialize(params, pub) {
        const buffer = new ArrayBuffer(78);
        const view = new DataView(buffer);
        let offset = 0;
        view.setUint32(offset, pub ? params.getBip32HeaderPub() : params.getBip32HeaderPriv(), false);
        offset += 4;
        view.setUint8(offset, this.depth);
        offset += 1;
        view.setUint32(offset, this.getParentFingerprint(), false);
        offset += 4;
        view.setUint32(offset, this.getChildNumber().getI(), false);
        offset += 4;
        const chainCodeBytes = this.getChainCode();
        new Uint8Array(buffer, offset, 32).set(chainCodeBytes);
        offset += 32;
        const keyBytes = pub ? this.getPubKeyBytes() : this.getPrivKeyBytes33();
        new Uint8Array(buffer, offset, 33).set(keyBytes);
        offset += 33;
        if (offset !== 78) {
            throw new Error("Serialization error: buffer position is not 78");
        }
        return new Uint8Array(buffer);
    }
    serializePubB58(params) {
        return DeterministicKey.toBase58(this.serialize(params, true));
    }
    serializePrivB58(params) {
        return DeterministicKey.toBase58(this.serialize(params, false));
    }
    static toBase58(data) {
        return Base58.encode(DeterministicKey.addChecksum(data));
    }
    static deserializeB58(...args) {
        let parent = null;
        let base58;
        let params;
        if (args.length === 2) {
            [base58, params] = args;
        }
        else if (args.length === 3) {
            [parent, base58, params] = args;
        }
        else {
            throw new Error("Invalid number of arguments");
        }
        const decoded = Base58.decodeChecked(base58);
        return DeterministicKey.deserialize(params, decoded, parent);
    }
    static deserialize(...args) {
        let params;
        let serializedKey;
        let parent = null;
        if (args.length === 2) {
            [params, serializedKey] = args;
        }
        else if (args.length === 3) {
            [params, serializedKey, parent] = args;
        }
        else {
            throw new Error("Invalid number of arguments");
        }
        const buffer = serializedKey.buffer;
        const view = new DataView(buffer, serializedKey.byteOffset, serializedKey.byteLength);
        let offset = 0;
        const header = view.getUint32(offset, false);
        offset += 4;
        const pub = header === params.getBip32HeaderPub();
        const depth = view.getUint8(offset);
        offset += 1;
        const parentFingerprint = view.getUint32(offset, false);
        offset += 4;
        const i = view.getUint32(offset, false);
        const childNumber = new ChildNumber(i);
        offset += 4;
        let path;
        if (parent !== null) {
            if (parentFingerprint === 0) {
                throw new Error("Parent was provided but this key doesn't have one");
            }
            if (parent.getFingerprint() !== parentFingerprint) {
                throw new Error("Parent fingerprints don't match");
            }
            path = HDUtils.append(parent.getPath(), childNumber);
            if (path.length !== depth) {
                throw new Error("Depth does not match");
            }
        }
        else {
            if (depth >= 1) {
                path = [childNumber];
            }
            else {
                path = [];
            }
        }
        const chainCode = new Uint8Array(buffer, serializedKey.byteOffset + offset, 32);
        offset += 32;
        const keyData = new Uint8Array(buffer, serializedKey.byteOffset + offset, 33);
        offset += 33;
        if (offset !== serializedKey.byteLength) {
            throw new Error("Found unexpected data in key");
        }
        if (pub) {
            return new DeterministicKey(path, chainCode, ECPoint.decodePoint(keyData), null, parent, depth, parentFingerprint);
        }
        else {
            const privBI = BigInt('0x' + Utils.HEX.encode(keyData));
            return new DeterministicKey(path, chainCode, null, privBI, parent, depth, parentFingerprint);
        }
    }
    getCreationTimeSeconds() {
        if (this.parent !== null) {
            return this.parent.getCreationTimeSeconds();
        }
        else {
            return super.getCreationTimeSeconds();
        }
    }
    setCreationTimeSeconds(newCreationTimeSeconds) {
        if (this.parent !== null) {
            throw new Error("Creation time can only be set on root keys.");
        }
        else {
            super.setCreationTimeSeconds(newCreationTimeSeconds);
        }
    }
    hasPrivateKey() {
        return this.hasPrivKey();
    }
    equals(o) {
        if (this === o)
            return true;
        if (!(o instanceof DeterministicKey))
            return false;
        const pubEqual = this._pub === o._pub || (this._pub !== null && o._pub !== null && this._pub.equals(o._pub));
        return pubEqual &&
            DeterministicKey.bytesEqual(this.chainCode, o.chainCode) &&
            this.childNumberPath.length === o.childNumberPath.length &&
            this.childNumberPath.every((cn, i) => cn.equals(o.childNumberPath[i]));
    }
    hashCode() {
        let result = this._pub?.hashCode() ?? 0;
        result = 31 * result + this.chainCode.reduce((acc, byte) => acc + byte, 0);
        result = 31 * result + this.childNumberPath.reduce((acc, cn) => acc + cn.hashCode(), 0);
        return result;
    }
    toString() {
        let s = `DeterministicKey{pub=${Utils.HEX.encode(this.getPubKeyBytes())}, ` +
            `chainCode=${Utils.HEX.encode(this.chainCode)}, path=${this.getPathAsString()}`;
        if (this.creationTimeSeconds > 0) {
            s += `, creationTimeSeconds=${this.creationTimeSeconds}`;
        }
        s += `, isEncrypted=${this.isEncrypted()}, isPubKeyOnly=${this.isPubKeyOnly()}}`;
        return s;
    }
    formatKeyWithAddress(includePrivateKeys, builder) {
        builder.push(`  (${this.getPathAsString()})`);
        if (includePrivateKeys) {
            builder.push(`  Private key not available`);
        }
    }
    static publicPointFromPrivate(priv) {
        return ECPoint.fromPrivate(priv);
    }
}
DeterministicKey.CHILDNUM_ORDER = (k1, k2) => {
    const cn1 = k1.getChildNumber();
    const cn2 = k2.getChildNumber();
    return cn1.compareTo(cn2);
};
