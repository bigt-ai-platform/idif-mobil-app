import { DeterministicKeyChain, DeterministicKeyChainBuilder } from './DeterministicKeyChain.js';
import { BloomFilter } from '../core/BloomFilter.js';
import { Utils } from '../utils/Utils.js';
import { ScriptBuilder } from '../script/ScriptBuilder.js';
import { Preconditions } from '../utils/Preconditions.js';
import { RedeemData } from './RedeemData.js';
/**
 * <p>A multi-signature keychain using synchronized HD keys (a.k.a HDM)</p>
 * <p>This keychain keeps track of following keychains that follow the account key of this keychain.
 * You can get P2SH addresses to receive coins to from this chain. The threshold - sigsRequiredToSpend
 * specifies how many signatures required to spend transactions for this married keychain. This value should not exceed
 * total number of keys involved (one followed key plus number of following keys), otherwise IllegalArgumentException
 * will be thrown.</p>
 * <p>IMPORTANT: As of Bitcoin Core 0.9 all multisig transactions which require more than 3 public keys are non-standard
 * and such spends won't be processed by peers with default settings, essentially making such transactions almost
 * nonspendable</p>
 * <p>This method will throw an IllegalStateException, if the keychain is already married or already has leaf keys
 * issued.</p>
 */
export class MarriedKeyChain extends DeterministicKeyChain {
    // Single constructor implementation to handle overloads
    constructor(params, arg1, arg2) {
        // Call super unconditionally as the first statement.
        // The DeterministicKeyChain constructor already handles the union type for its second argument.
        super(params, arg1);
        this.marriedKeysRedeemData = new Map();
        this.followingKeyChains = [];
        this.sigsRequiredToSpend = 1;
        // The 'crypter' parameter is not passed to super, as DeterministicKeyChain doesn't use it in its constructor.
        // If crypter is needed for MarriedKeyChain specific logic, it would be handled here.
    }
    /** Builds a {@link MarriedKeyChain} */
    static builder() {
        return new MarriedKeyChainBuilder();
    }
    setFollowingKeyChains(followingKeyChains) {
        Preconditions.checkArgument(followingKeyChains.length > 0);
        this.followingKeyChains = followingKeyChains;
    }
    isMarried() {
        return true;
    }
    /** Create a new married key and return the matching output script */
    freshOutputScript(purpose) {
        const followedKey = this.getKey(purpose);
        const keys = [followedKey]; // Cast to PQKey
        for (const keyChain of this.followingKeyChains) {
            const followingKey = keyChain.getKey(purpose);
            Preconditions.checkState(followedKey.getChildNumber().equals(followingKey.getChildNumber()), "Following keychains should be in sync");
            keys.push(followingKey); // Cast to PQKey
        }
        const redeemScript = ScriptBuilder.createRedeemScript(this.sigsRequiredToSpend, keys);
        return ScriptBuilder.createP2SHOutputScript(redeemScript.getProgram());
    }
    getMarriedKeysWithFollowed(followedKey) {
        const keys = [];
        for (const keyChain of this.followingKeyChains) {
            keyChain.maybeLookAhead();
            keys.push(keyChain.getKeyByPath(followedKey.getPath())); // Cast to PQKey
        }
        keys.push(followedKey); // Cast to PQKey
        return keys;
    }
    /** Get the redeem data for a key in this married chain */
    getRedeemData(followedKey) {
        const marriedKeys = this.getMarriedKeysWithFollowed(followedKey);
        const redeemScript = ScriptBuilder.createRedeemScript(this.sigsRequiredToSpend, marriedKeys);
        return RedeemData.of(marriedKeys, redeemScript);
    }
    addFollowingAccountKeys(followingAccountKeys, sigsRequiredToSpend) {
        Preconditions.checkArgument(sigsRequiredToSpend <= followingAccountKeys.length + 1, "Multisig threshold can't exceed total number of keys");
        Preconditions.checkState(this.numLeafKeysIssued() === 0, "Active keychain already has keys in use");
        Preconditions.checkState(this.followingKeyChains.length === 0);
        const followingKeyChains = [];
        for (const key of followingAccountKeys) {
            Preconditions.checkArgument(key.getPath().length === this.getAccountPath().length, "Following keys have to be account keys");
            const chain = DeterministicKeyChain.watchAndFollow(key, this.params);
            if (this.lookaheadSize >= 0) {
                chain.setLookaheadSize(this.lookaheadSize);
            }
            followingKeyChains.push(chain);
        }
        this.sigsRequiredToSpend = sigsRequiredToSpend;
        this.followingKeyChains = followingKeyChains;
    }
    setLookaheadSize(lookaheadSize) {
        super.setLookaheadSize(lookaheadSize);
        if (this.followingKeyChains != null) {
            for (const followingChain of this.followingKeyChains) {
                followingChain.setLookaheadSize(lookaheadSize);
            }
        }
    }
    serializeToProtobuf() {
        const result = [];
        for (const chain of this.followingKeyChains) {
            result.push(...chain.serializeMyselfToProtobuf());
        }
        result.push(...this.serializeMyselfToProtobuf());
        return result;
    }
    formatAddresses(includePrivateKeys, params, builder) {
        for (const followingChain of this.followingKeyChains) {
            builder.push(`Following chain:  ${followingChain.getWatchingKey().serializePubB58(params)}\n`);
        }
        builder.push('\n');
        for (const redeemData of this.marriedKeysRedeemData.values()) {
            this.formatScript(ScriptBuilder.createP2SHOutputScript(redeemData.redeemScript.getProgram()), builder, params);
        }
    }
    formatScript(script, builder, params) {
        builder.push("  addr:");
        builder.push(script.getToAddress(params).toString());
        builder.push("  hash160:");
        builder.push(Utils.HEX.encode(script.getPubKeyHash()));
        if (script.getCreationTimeSeconds && script.getCreationTimeSeconds() > 0) {
            builder.push(`  creationTimeSeconds:${script.getCreationTimeSeconds()}`);
        }
        builder.push('\n');
    }
    maybeLookAheadScripts() {
        super.maybeLookAhead();
        const numLeafKeys = this.getLeafKeys().length;
        Preconditions.checkState(this.marriedKeysRedeemData.size <= numLeafKeys, "Number of scripts is greater than number of leaf keys");
        if (this.marriedKeysRedeemData.size === numLeafKeys) {
            return;
        }
        this.maybeLookAhead();
        for (const followedKey of this.getLeafKeys()) {
            const redeemData = this.getRedeemData(followedKey);
            const scriptPubKey = ScriptBuilder.createP2SHOutputScript(redeemData.redeemScript.getProgram());
            this.marriedKeysRedeemData.set(Array.from(new Uint8Array(scriptPubKey.getPubKeyHash())).map(b => b.toString(16).padStart(2, '0')).join(''), redeemData);
        }
    }
    findRedeemDataByScriptHash(bytes) {
        const hex = Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, '0')).join('');
        return this.marriedKeysRedeemData.get(hex) || null;
    }
    getFilter(size, falsePositiveRate, tweak) {
        const filter = new BloomFilter(this.params, size, falsePositiveRate, tweak);
        for (const [key, redeemData] of this.marriedKeysRedeemData.entries()) {
            const keyBytes = new Uint8Array(key.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
            filter.insert(keyBytes);
            filter.insert(redeemData.redeemScript.getProgram());
        }
        return filter;
    }
    numBloomFilterEntries() {
        this.maybeLookAhead();
        return this.getLeafKeys().length * 2;
    }
}
// Builder class for MarriedKeyChain
export class MarriedKeyChainBuilder extends DeterministicKeyChainBuilder {
    constructor() {
        super(...arguments);
        // Removed duplicate protected properties as they are inherited from DeterministicKeyChainBuilder
        // These properties are now managed by the superclass's methods or passed directly to build.
        this._followingKeys = []; // Renamed to avoid conflict
        this._threshold = 0; // Renamed to avoid conflict
    }
    followingKeys(followingKeys) {
        this._followingKeys = followingKeys;
        return this.self();
    }
    followingKeysSingle(followingKey, ...followingKeys) {
        this._followingKeys = [followingKey, ...followingKeys];
        return this.self();
    }
    /**
     * Threshold, or <code>(followingKeys.size() + 1) / 2 + 1)</code> (majority) if unspecified.</p>
     * <p>IMPORTANT: As of Bitcoin Core 0.9 all multisig transactions which require more than 3 public keys are non-standard
     * and such spends won't be processed by peers with default settings, essentially making such transactions almost
     * nonspendable</p>
     */
    threshold(threshold) {
        this._threshold = threshold;
        return this.self();
    }
    build(params) {
        // Access inherited properties via their protected names (e.g., this._random)
        Preconditions.checkState(this._random != null || this._entropy != null || this._seed != null || this._watchingKey != null, "Must provide either entropy or random or seed or watchingKey");
        Preconditions.checkNotNull(this._followingKeys, "followingKeys must be provided");
        let chain;
        if (this._threshold === 0) {
            this._threshold = Math.floor((this._followingKeys.length + 1) / 2) + 1;
        }
        if (this._random != null) {
            throw new Error("SecureRandom constructor not yet implemented for MarriedKeyChain");
        }
        else if (this._entropy != null) {
            throw new Error("Entropy constructor not yet implemented for MarriedKeyChain");
        }
        else if (this._seed != null) {
            this._seed.setCreationTimeSeconds(this._seedCreationTimeSecs);
            chain = new MarriedKeyChain(params, this._seed);
        }
        else if (this._watchingKey != null) {
            chain = new MarriedKeyChain(params, this._watchingKey);
        }
        else {
            throw new Error("Invalid builder state");
        }
        chain.addFollowingAccountKeys(this._followingKeys, this._threshold);
        return chain;
    }
}
