import { DeterministicKeyChain, DeterministicKeyChainBuilder } from './DeterministicKeyChain';
import { DeterministicSeed } from './DeterministicSeed';
import { DeterministicKey } from '../crypto/DeterministicKey';
import { KeyCrypter } from '../crypto/KeyCrypter';
import { BloomFilter } from '../core/BloomFilter';
import { NetworkParameters } from '../params/NetworkParameters';
import { Script } from '../script/Script';
import { RedeemData } from './RedeemData';
import { KeyPurpose } from './KeyChain';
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
export declare class MarriedKeyChain extends DeterministicKeyChain {
    private marriedKeysRedeemData;
    private followingKeyChains;
    sigsRequiredToSpend: number;
    constructor(params: NetworkParameters, arg1: DeterministicKey | DeterministicSeed, arg2?: KeyCrypter);
    /** Builds a {@link MarriedKeyChain} */
    static builder<T extends MarriedKeyChainBuilder<T>>(): MarriedKeyChainBuilder<any>;
    setFollowingKeyChains(followingKeyChains: DeterministicKeyChain[]): void;
    isMarried(): boolean;
    /** Create a new married key and return the matching output script */
    freshOutputScript(purpose: KeyPurpose): Script;
    private getMarriedKeysWithFollowed;
    /** Get the redeem data for a key in this married chain */
    getRedeemData(followedKey: DeterministicKey): RedeemData;
    addFollowingAccountKeys(followingAccountKeys: DeterministicKey[], sigsRequiredToSpend: number): void;
    setLookaheadSize(lookaheadSize: number): void;
    serializeToProtobuf(): any[];
    protected formatAddresses(includePrivateKeys: boolean, params: NetworkParameters, builder: string[]): void;
    private formatScript;
    maybeLookAheadScripts(): void;
    findRedeemDataByScriptHash(bytes: Uint8Array): RedeemData | null;
    getFilter(size: number, falsePositiveRate: number, tweak: number): BloomFilter;
    numBloomFilterEntries(): number;
}
export declare class MarriedKeyChainBuilder<T extends MarriedKeyChainBuilder<T>> extends DeterministicKeyChainBuilder<T> {
    private _followingKeys;
    private _threshold;
    followingKeys(followingKeys: DeterministicKey[]): T;
    followingKeysSingle(followingKey: DeterministicKey, ...followingKeys: DeterministicKey[]): T;
    /**
     * Threshold, or <code>(followingKeys.size() + 1) / 2 + 1)</code> (majority) if unspecified.</p>
     * <p>IMPORTANT: As of Bitcoin Core 0.9 all multisig transactions which require more than 3 public keys are non-standard
     * and such spends won't be processed by peers with default settings, essentially making such transactions almost
     * nonspendable</p>
     */
    threshold(threshold: number): T;
    build(params: NetworkParameters): MarriedKeyChain;
}
//# sourceMappingURL=MarriedKeyChain.d.ts.map