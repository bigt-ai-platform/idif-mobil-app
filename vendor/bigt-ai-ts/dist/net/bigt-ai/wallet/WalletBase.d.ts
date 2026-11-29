import { KeyChainGroup } from './KeyChainGroup';
import { NetworkParameters } from '../params/NetworkParameters';
import { PQKey } from '../crypto/pq/PQKey';
import { ECKey } from '../core/ECKey';
import { KeyCrypter, KeyParameter } from '../crypto/KeyCrypter';
import { TransactionSigner } from '../signers/TransactionSigner';
import { Key as ProtosKey } from './Protos';
import { RedeemData } from './RedeemData';
import { Transaction } from '../core/Transaction';
import { KeyBag } from './KeyBag';
import { EncryptionType } from '../crypto/EncryptableItem';
import { Mutex } from '../utils/Mutex';
export declare abstract class WalletBase implements KeyBag {
    protected readonly lock: Mutex;
    protected readonly keyChainGroupLock: Mutex;
    protected serverURL: string | null;
    protected static readonly SPENTPENDINGTIMEOUT = 120000;
    protected fee: boolean;
    protected keyChainGroup: KeyChainGroup;
    params: NetworkParameters;
    protected version: number;
    protected signers: TransactionSigner[];
    getNetworkParameters(): NetworkParameters;
    addTransactionSigner(signer: TransactionSigner): void;
    getTransactionSigners(): TransactionSigner[];
    removeImportedKey(key: ECKey | PQKey): boolean;
    /**
     * Returns the imported PQ keys only (legacy EC keys excluded). Prefer
     * {@link #getAllImportedKeys()} when both key types must be considered.
     */
    getImportedPQKeys(): PQKey[];
    /**
     * @deprecated Ambiguous name — returns PQ keys only. Use
     *             {@link #getImportedPQKeys()} (PQ only) or
     *             {@link #getAllImportedKeys()} (both key types).
     */
    getImportedKeys(): PQKey[];
    getAllImportedKeys(): (ECKey | PQKey)[];
    importKey(key: ECKey | PQKey): boolean;
    importKeys(keys: (ECKey | PQKey)[]): number;
    private checkNoDeterministicKeys;
    importKeysAndEncrypt(keys: PQKey[], password: string): Promise<number>;
    importKeysAndEncryptWithAesKey(keys: PQKey[], aesKey: KeyParameter): number;
    findKeyFromPubHash(pubkeyHash: Uint8Array): Promise<ECKey | PQKey | null>;
    findKeyFromPubKey(pubkey: Uint8Array): Promise<ECKey | PQKey | null>;
    findRedeemDataFromScriptHash(payToScriptHash: Uint8Array): Promise<RedeemData | null>;
    encrypt(password: string): Promise<void>;
    encryptWithKey(keyCrypter: KeyCrypter, aesKey: KeyParameter): void;
    decrypt(password: string): Promise<void>;
    decryptWithKey(aesKey: KeyParameter): void;
    getKeyCrypter(): KeyCrypter | null;
    getEncryptionType(): EncryptionType;
    isEncrypted(): boolean;
    protected serializeKeyChainGroupToProtobuf(): Promise<ProtosKey[]>;
    saveToFile(temp: File, destFile: File): void;
    saveTo(stream: any): void;
    getParams(): NetworkParameters;
    getVersion(): number;
    setVersion(version: number): void;
    signTransaction(tx: Transaction, aesKey: KeyParameter, missingSigsMode: any): Promise<void>;
    signTransactionWithAesKey(tx: Transaction, aesKey: KeyParameter): Promise<void>;
    walletKeys(aesKey: KeyParameter | null): Promise<PQKey[]>;
    /**
     * @deprecated Ambiguous name — returns PQ keys only. Use
     *             {@link #walletPQKeys(KeyParameter)} (PQ only) or
     *             {@link #walletKeysAll(KeyParameter)} (both key types).
     */
    walletPQKeys(aesKey: KeyParameter | null): Promise<PQKey[]>;
    /**
     * Returns all keys in the wallet (both legacy EC and PQ), matching Java
     * WalletBase.walletKeysAll(KeyParameter).
     */
    walletKeysAll(aesKey: KeyParameter | null): Promise<(ECKey | PQKey)[]>;
    walletKeysWithoutAesKey(): Promise<PQKey[]>;
    setServerURL(contextRoot: string): void;
    getFee(): boolean;
    setFee(fee: boolean): void;
    getServerURL(): string;
    getKeyChainGroup(): KeyChainGroup;
}
//# sourceMappingURL=WalletBase.d.ts.map