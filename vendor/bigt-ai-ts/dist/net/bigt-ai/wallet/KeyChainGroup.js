import { EncryptedData } from '../crypto/EncryptedData.js';
import { Address } from "../core/Address.js";
import { PQKey } from "../crypto/pq/PQKey.js";
import { ECKey } from "../core/ECKey.js";
import { Utils } from "../utils/Utils.js";
import { UnreadableWalletException } from "./UnreadableWalletException.js";
// Correctly import the 'Key' message interface and alias it to avoid name clashes.
import { KeyType } from "../wallet/Protos.js";
/**
 * A KeyChainGroup is a container for one or more KeyChain instances.
 * It is the primary class for managing all keys in a wallet, including
 * standard imported keys (in a BasicKeyChain) and Hierarchical Deterministic (HD)
 * key chains (in DeterministicKeyChain instances).
 */
export class KeyChainGroup {
    constructor(params, initialChains) {
        this.params = params;
        this.lock = {}; // Simplified lock
        this.chains = [];
        this.keys = [];
        this.currentKeys = new Map();
        this.currentAddresses = new Map();
        this.keyCrypter = null;
        this.lookaheadSize = 100;
        this.lookaheadThreshold = 33;
        if (initialChains) {
            this.chains.push(...initialChains);
        }
    }
    // --- Placeholder methods with corrected signatures where necessary ---
    maybeLookaheadScripts() { }
    createAndActivateNewHDChain() { }
    addAndActivateHDChain(chain) { }
    getActiveKeyChain() {
        // The active chain is typically the last one in the list.
        if (this.chains.length === 0)
            throw new Error("No active HD chain!");
        return this.chains[this.chains.length - 1];
    }
    getLookaheadSize() { return this.lookaheadSize; }
    setLookaheadThreshold(num) { this.lookaheadThreshold = num; }
    getLookaheadThreshold() {
        return this.lookaheadThreshold;
    }
    importKeys(...keys) {
        let count = 0;
        for (const key of keys) {
            if (!this.hasKey(key)) {
                this.keys.push(key);
                count++;
            }
        }
        return count;
    }
    removeImportedKey(key) {
        const index = this.keys.findIndex(k => Utils.arraysEqual(new Uint8Array(k.getPublicKeyBytes()), new Uint8Array(key.getPublicKeyBytes())));
        if (index > -1) {
            this.keys.splice(index, 1);
            return true;
        }
        return false;
    }
    findKeyFromPubKey(pubkey) {
        for (const key of this.keys) {
            // Ensure key has the getPubKey method
            if (key && typeof key.getPubKey === 'function') {
                if (key.getPubKey().every((v, i) => v === pubkey[i])) {
                    return key;
                }
            }
        }
        return null;
    }
    currentKey(purpose) {
        if (this.keys.length > 0) {
            return this.keys[this.keys.length - 1];
        }
        return this.freshKey(purpose);
    }
    currentAddress(purpose) {
        const key = this.currentKey(purpose);
        return key ? Address.fromKey(this.params, key) : null;
    }
    freshKey(purpose) {
        const key = PQKey.createNewKey();
        this.importKeys(key);
        return key;
    }
    freshAddress(purpose) {
        const key = this.freshKey(purpose);
        return Address.fromKey(this.params, key);
    }
    async encrypt(keyCrypter, aesKey) {
        this.keyCrypter = keyCrypter;
        const newKeys = [];
        for (const key of this.keys) {
            newKeys.push(await key.encrypt(keyCrypter, aesKey));
        }
        this.keys.length = 0;
        this.keys.push(...newKeys);
    }
    async decrypt(aesKey) {
        if (!this.keyCrypter) {
            return;
        }
        const newKeys = [];
        for (const key of this.keys) {
            newKeys.push(await key.decrypt(this.keyCrypter, aesKey));
        }
        this.keys.length = 0;
        this.keys.push(...newKeys);
        this.keyCrypter = null;
    }
    isEncrypted() {
        return this.keyCrypter !== null;
    }
    getImportedKeys() {
        return this.keys;
    }
    numKeys() {
        return this.keys.length;
    }
    checkPassword(password) {
        return false;
    }
    checkAESKey(aesKey) {
        return false;
    }
    importKeysAndEncrypt(keys, aesKey) {
        return 0;
    }
    findRedeemDataFromScriptHash(scriptHash) {
        return null;
    }
    markP2SHAddressAsUsed(address) {
        /* TODO: Implement */
    }
    findKeyFromPubHash(pubkeyHash) {
        for (const key of this.keys) {
            // Ensure key has the getPubKeyHash method
            if (key && typeof key.getPubKeyHash === 'function') {
                if (key.getPubKeyHash().every((v, i) => v === pubkeyHash[i])) {
                    return key;
                }
            }
        }
        return null;
    }
    markPubKeyHashAsUsed(pubkeyHash) {
        /* TODO: Implement */
    }
    hasKey(key) {
        return this.keys.some(k => Utils.arraysEqual(new Uint8Array(k.getPublicKeyBytes()), new Uint8Array(key.getPublicKeyBytes())));
    }
    markPubKeyAsUsed(pubkey) {
        /* TODO: Implement */
    }
    isMarried() {
        return false;
    }
    isWatching() { return false; }
    getKeyCrypter() { return this.keyCrypter; }
    getEarliestKeyCreationTime() { return 0; }
    getBloomFilterElementCount() { return 0; }
    getBloomFilter(size, falsePositiveRate, nTweak) { return {}; }
    isRequiringUpdateAllBloomFilter() { return false; }
    /**
     * Converts all keys in all chains to their protobuf representation.
     */
    toProtobuf() {
        const protoKeys = [];
        for (const key of this.keys) {
            const keyProto = {};
            keyProto.creation_timestamp = key.getCreationTimeSeconds() * 1000;
            keyProto.public_key = key.getPubKey();
            if (key.isEncrypted()) {
                const enc = key.getEncryptedData();
                keyProto.encrypted_data = {
                    initialisation_vector: enc.initialisationVector,
                    encrypted_private_key: enc.encryptedBytes
                };
                keyProto.type = KeyType.ENCRYPTED_SCRYPT_AES;
            }
            else if (key.hasPrivateKey()) {
                keyProto.secret_bytes = key.getSecretBytes();
                keyProto.type = KeyType.ORIGINAL;
            }
            else {
                keyProto.type = KeyType.ORIGINAL;
            }
            protoKeys.push(keyProto);
        }
        return protoKeys;
    }
    /**
     * Creates a KeyChainGroup from unencrypted protobuf data.
     */
    static fromProtobufUnencrypted(params, keys, factory) {
        const group = new KeyChainGroup(params);
        group.deserializeKeysFromProtobuf(keys, null);
        return group;
    }
    /**
     * Creates a KeyChainGroup from encrypted protobuf data.
     */
    static fromProtobufEncrypted(params, keys, crypter, factory) {
        const group = new KeyChainGroup(params);
        group.keyCrypter = crypter;
        group.deserializeKeysFromProtobuf(keys, crypter);
        return group;
    }
    /**
     * Reconstructs the imported EC keys from the old `.wallet` (protobuf) key
     * messages. Mirrors Java BasicKeyChain.deserializeFromProtobuf(): only
     * ORIGINAL and ENCRYPTED_SCRYPT_AES key types are recognised, all others are
     * ignored.
     */
    deserializeKeysFromProtobuf(keys, crypter) {
        const imported = [];
        for (const key of keys) {
            if (key.type !== KeyType.ORIGINAL && key.type !== KeyType.ENCRYPTED_SCRYPT_AES) {
                continue;
            }
            const encrypted = key.type === KeyType.ENCRYPTED_SCRYPT_AES;
            const priv = key.secret_bytes !== undefined ? key.secret_bytes : null;
            if (!key.public_key) {
                throw new UnreadableWalletException("Public key missing");
            }
            const pub = key.public_key;
            let ecKey;
            if (encrypted) {
                if (!crypter) {
                    throw new UnreadableWalletException("This wallet is encrypted but encrypt() was not called prior to deserialization");
                }
                if (!key.encrypted_data) {
                    throw new UnreadableWalletException("Encrypted private key data missing");
                }
                const proto = key.encrypted_data;
                const encryptedData = new EncryptedData(proto.initialisation_vector, proto.encrypted_private_key);
                ecKey = ECKey.fromEncrypted(encryptedData, crypter, pub);
            }
            else {
                if (priv !== null) {
                    ecKey = ECKey.fromPrivateAndPrecalculatedPublic(priv, pub);
                }
                else {
                    ecKey = ECKey.fromPublicOnly(pub);
                }
            }
            if (key.creation_timestamp !== undefined) {
                ecKey.setCreationTimeSeconds(Math.floor(key.creation_timestamp / 1000));
            }
            imported.push(ecKey);
        }
        this.importKeys(...imported);
    }
    isDeterministicUpgradeRequired() { return false; }
}
