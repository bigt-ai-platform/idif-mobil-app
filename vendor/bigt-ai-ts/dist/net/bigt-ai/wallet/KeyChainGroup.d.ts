import { DeterministicKeyChain } from "./DeterministicKeyChain";
import { NetworkParameters } from "../params/NetworkParameters";
import { DeterministicKey } from "../crypto/DeterministicKey";
import { KeyPurpose } from "./KeyChain";
import { KeyCrypter } from "../crypto/KeyCrypter";
import { KeyParameter } from "../utils/KeyParameter";
import { Address } from "../core/Address";
import { BloomFilter } from "../core/BloomFilter";
import { PQKey } from "../crypto/pq/PQKey";
import { ECKey } from "../core/ECKey";
import { RedeemData } from "./RedeemData";
import { Key as ProtoKey } from "../wallet/Protos";
/** A KeyBag is a collection of keys and key chains. */
interface KeyBag {
}
/** A KeyChainFactory creates KeyChain instances from protobuf data. */
interface KeyChainFactory {
}
/**
 * A KeyChainGroup is a container for one or more KeyChain instances.
 * It is the primary class for managing all keys in a wallet, including
 * standard imported keys (in a BasicKeyChain) and Hierarchical Deterministic (HD)
 * key chains (in DeterministicKeyChain instances).
 */
export declare class KeyChainGroup implements KeyBag {
    protected params: NetworkParameters;
    protected readonly lock: {};
    protected readonly chains: DeterministicKeyChain[];
    protected readonly keys: (ECKey | PQKey)[];
    protected currentKeys: Map<KeyPurpose, DeterministicKey>;
    protected currentAddresses: Map<KeyPurpose, Address>;
    keyCrypter: KeyCrypter | null;
    lookaheadSize: number;
    lookaheadThreshold: number;
    constructor(params: NetworkParameters, initialChains?: DeterministicKeyChain[]);
    maybeLookaheadScripts(): void;
    createAndActivateNewHDChain(): void;
    addAndActivateHDChain(chain: DeterministicKeyChain): void;
    getActiveKeyChain(): DeterministicKeyChain;
    getLookaheadSize(): number;
    setLookaheadThreshold(num: number): void;
    getLookaheadThreshold(): number;
    importKeys(...keys: (ECKey | PQKey)[]): number;
    removeImportedKey(key: ECKey | PQKey): boolean;
    findKeyFromPubKey(pubkey: Uint8Array): (ECKey | PQKey) | null;
    currentKey(purpose: KeyPurpose): ECKey | PQKey;
    currentAddress(purpose: KeyPurpose): Address;
    freshKey(purpose: KeyPurpose): PQKey;
    freshAddress(purpose: KeyPurpose): Address;
    encrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<void>;
    decrypt(aesKey: KeyParameter): Promise<void>;
    isEncrypted(): boolean;
    getImportedKeys(): (ECKey | PQKey)[];
    numKeys(): number;
    checkPassword(password: string): boolean;
    checkAESKey(aesKey: KeyParameter): boolean;
    importKeysAndEncrypt(keys: PQKey[], aesKey: KeyParameter): number;
    findRedeemDataFromScriptHash(scriptHash: Uint8Array): RedeemData | null;
    markP2SHAddressAsUsed(address: Address): void;
    findKeyFromPubHash(pubkeyHash: Uint8Array): (ECKey | PQKey) | null;
    markPubKeyHashAsUsed(pubkeyHash: Uint8Array): void;
    hasKey(key: ECKey | PQKey): boolean;
    markPubKeyAsUsed(pubkey: Uint8Array): void;
    isMarried(): boolean;
    isWatching(): boolean;
    getKeyCrypter(): KeyCrypter | null;
    getEarliestKeyCreationTime(): number;
    getBloomFilterElementCount(): number;
    getBloomFilter(size: number, falsePositiveRate: number, nTweak: number): BloomFilter;
    isRequiringUpdateAllBloomFilter(): boolean;
    /**
     * Converts all keys in all chains to their protobuf representation.
     */
    toProtobuf(): ProtoKey[];
    /**
     * Creates a KeyChainGroup from unencrypted protobuf data.
     */
    static fromProtobufUnencrypted(params: NetworkParameters, keys: ProtoKey[], factory: KeyChainFactory): KeyChainGroup;
    /**
     * Creates a KeyChainGroup from encrypted protobuf data.
     */
    static fromProtobufEncrypted(params: NetworkParameters, keys: ProtoKey[], crypter: KeyCrypter, factory: KeyChainFactory): KeyChainGroup;
    /**
     * Reconstructs the imported EC keys from the old `.wallet` (protobuf) key
     * messages. Mirrors Java BasicKeyChain.deserializeFromProtobuf(): only
     * ORIGINAL and ENCRYPTED_SCRYPT_AES key types are recognised, all others are
     * ignored.
     */
    private deserializeKeysFromProtobuf;
    isDeterministicUpgradeRequired(): boolean;
}
export {};
//# sourceMappingURL=KeyChainGroup.d.ts.map