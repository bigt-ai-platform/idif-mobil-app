import { DeterministicSeed } from './DeterministicSeed.js';
import { DeterministicHierarchy } from '../crypto/DeterministicHierarchy.js';
import { ChildNumber } from '../crypto/ChildNumber.js';
import { BasicKeyChain } from './BasicKeyChain.js';
import { HDKeyDerivation } from '../crypto/HDKeyDerivation.js';
import { Preconditions } from '../utils/Preconditions.js';
export class DeterministicKeyChain {
    // Simplified constructor to accept a single union type for seedOrKey
    constructor(params, seedOrKey) {
        this.rootKey = null;
        this.seed = null;
        this.lookaheadSize = 100;
        this.issuedExternalKeys = 0;
        this.issuedInternalKeys = 0;
        this.keyLookaheadEpoch = 0;
        this.isFollowing = false;
        this.sigsRequiredToSpend = 1;
        this.params = params;
        this.basicKeyChain = new BasicKeyChain(this.params);
        this.lookaheadThreshold = this.calcDefaultLookaheadThreshold();
        if (seedOrKey instanceof DeterministicSeed) {
            this.seed = seedOrKey;
            if (!this.seed.isEncrypted()) {
                const seedBytes = this.seed.getSeedBytes();
                if (!seedBytes)
                    throw new Error("Seed bytes are null");
                this.rootKey = HDKeyDerivation.createMasterPrivateKey(seedBytes);
                this.rootKey.setCreationTimeSeconds(this.seed.getCreationTimeSeconds());
                this.addToBasicChain(this.rootKey);
                this.hierarchy = new DeterministicHierarchy(this.rootKey);
                this.initializeHierarchyUnencrypted();
            }
        }
        else { // It's a DeterministicKey
            const watchingKey = seedOrKey;
            if (watchingKey.isPubKeyOnly() !== true) {
                throw new Error("Private subtrees not currently supported");
            }
            if (watchingKey.getPath().length !== this.getAccountPath().length) {
                throw new Error("You can only watch an account key currently");
            }
            this.seed = null;
            this.rootKey = null;
            this.addToBasicChain(watchingKey);
            this.hierarchy = new DeterministicHierarchy(watchingKey);
            this.initializeHierarchyUnencrypted();
        }
    }
    calcDefaultLookaheadThreshold() {
        return Math.floor(this.lookaheadSize / 3);
    }
    getAccountPath() {
        return DeterministicKeyChain.ACCOUNT_ZERO_PATH;
    }
    initializeHierarchyUnencrypted() {
        const accountKey = this.hierarchy.get(this.getAccountPath(), false, true);
        const externalPath = [...this.getAccountPath(), ...DeterministicKeyChain.EXTERNAL_SUBPATH];
        this.externalParentKey = this.hierarchy.get(externalPath, false, true);
        const internalPath = [...this.getAccountPath(), ...DeterministicKeyChain.INTERNAL_SUBPATH];
        this.internalParentKey = this.hierarchy.get(internalPath, false, true);
        this.addToBasicChain(this.externalParentKey);
        this.addToBasicChain(this.internalParentKey);
    }
    addToBasicChain(key) {
        this.basicKeyChain.importKeys(key);
    }
    getKey(purpose) {
        if (this.rootKey) {
            return this.rootKey;
        }
        throw new Error("No root key available to derive from.");
    }
    getKeyByPath(path) {
        if (this.hierarchy) {
            return this.hierarchy.get(path, false, true);
        }
        throw new Error("Hierarchy not initialized.");
    }
    maybeLookAhead() {
        console.log("Performing lookahead...");
    }
    numLeafKeysIssued() {
        return this.issuedExternalKeys + this.issuedInternalKeys;
    }
    getLeafKeys() {
        const keys = [];
        if (this.rootKey) {
            keys.push(this.rootKey);
        }
        return keys;
    }
    getWatchingKey() {
        if (this.rootKey) {
            return this.rootKey.dropPrivateBytes();
        }
        throw new Error("No watching key available.");
    }
    serializeMyselfToProtobuf() {
        return [];
    }
    setLookaheadSize(lookaheadSize) {
        this.lookaheadSize = lookaheadSize;
    }
    static watchAndFollow(key, params) {
        const chain = new DeterministicKeyChain(params, key);
        chain.isFollowing = true;
        return chain;
    }
}
DeterministicKeyChain.DEFAULT_PASSPHRASE_FOR_MNEMONIC = "";
DeterministicKeyChain.ACCOUNT_ZERO_PATH = [ChildNumber.ZERO_HARDENED];
DeterministicKeyChain.EXTERNAL_SUBPATH = [ChildNumber.ZERO];
DeterministicKeyChain.INTERNAL_SUBPATH = [ChildNumber.ONE];
DeterministicKeyChain.EXTERNAL_PATH = [...DeterministicKeyChain.ACCOUNT_ZERO_PATH, ...DeterministicKeyChain.EXTERNAL_SUBPATH];
DeterministicKeyChain.INTERNAL_PATH = [...DeterministicKeyChain.ACCOUNT_ZERO_PATH, ...DeterministicKeyChain.INTERNAL_SUBPATH];
DeterministicKeyChain.BIP44_ACCOUNT_ZERO_PATH = [
    new ChildNumber(44, true), ChildNumber.ZERO_HARDENED, ChildNumber.ZERO_HARDENED
];
export class DeterministicKeyChainBuilder {
    constructor() {
        this._entropy = null;
        this._seed = null;
        this._watchingKey = null;
        this._passphrase = "";
        this._seedCreationTimeSecs = 0;
        this._bits = 128;
    }
    self() {
        return this;
    }
    random(random) { this._random = random; return this.self(); }
    entropy(entropy) { this._entropy = entropy; return this.self(); }
    seed(seed) { this._seed = seed; return this.self(); }
    watchingKey(watchingKey) { this._watchingKey = watchingKey; return this.self(); }
    passphrase(passphrase) { this._passphrase = passphrase; return this.self(); }
    seedCreationTimeSecs(seedCreationTimeSecs) { this._seedCreationTimeSecs = seedCreationTimeSecs; return this.self(); }
    bits(bits) { this._bits = bits; return this.self(); }
    build(params) {
        Preconditions.checkState(this._random != null || this._entropy != null || this._seed != null || this._watchingKey != null, "Must provide either entropy or random or seed or watchingKey");
        if (this._seed) {
            return new DeterministicKeyChain(params, this._seed);
        }
        else if (this._watchingKey) {
            return new DeterministicKeyChain(params, this._watchingKey);
        }
        else if (this._entropy) {
            const seed = new DeterministicSeed(null, this._entropy, null, null, this._seedCreationTimeSecs);
            return new DeterministicKeyChain(params, seed);
        }
        else if (this._random) {
            const entropy = new Uint8Array(this._bits / 8);
            for (let i = 0; i < entropy.length; i++) {
                entropy[i] = Math.floor(Math.random() * 256);
            }
            const seed = new DeterministicSeed(null, entropy, null, null, this._seedCreationTimeSecs);
            return new DeterministicKeyChain(params, seed);
        }
        throw new Error("Cannot build DeterministicKeyChain: insufficient parameters.");
    }
}
