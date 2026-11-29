import { KeyCrypter, KeyParameter } from '../crypto/KeyCrypter';
import { EncryptedData } from '../crypto/EncryptedData';
import { EncryptionType, EncryptableItem } from '../crypto/EncryptableItem';
/**
 * Holds the seed bytes for the BIP32 deterministic wallet algorithm, inside a
 * {@link DeterministicKeyChain}. The purpose of this wrapper is to simplify the encryption
 * code.
 */
export declare class DeterministicSeed implements EncryptableItem {
    static readonly DEFAULT_SEED_ENTROPY_BITS = 128;
    static readonly MAX_SEED_ENTROPY_BITS = 512;
    private readonly seedBytes;
    private readonly mnemonicCode;
    private readonly encryptedMnemonicCode;
    private readonly encryptedSeed;
    private creationTimeSeconds;
    constructor(mnemonicCode: string[] | null, seedBytes: Uint8Array | null, encryptedMnemonicCode: EncryptedData | null, encryptedSeed: EncryptedData | null, creationTimeSeconds: number);
    static fromMnemonicAndPassphrase(mnemonicCode: string[], passphrase: string, creationTimeSeconds: number): Promise<DeterministicSeed>;
    static fromMnemonicAndSeed(mnemonicCode: string[], seedBytes: Uint8Array, creationTimeSeconds: number): DeterministicSeed;
    static fromEncrypted(encryptedMnemonic: EncryptedData, encryptedSeed: EncryptedData | null, creationTimeSeconds: number): DeterministicSeed;
    static fromEntropy(entropy: Uint8Array, passphrase: string, creationTimeSeconds: number): Promise<DeterministicSeed>;
    static fromRandom(random: any, bits: number, passphrase: string, creationTimeSeconds: number): Promise<DeterministicSeed>;
    static fromMnemonicStringAndSeed(mnemonicString: string, seedBytes: Uint8Array, creationTimeSeconds: number): DeterministicSeed;
    private static getEntropy;
    isEncrypted(): boolean;
    toString(): string;
    toHexString(): string | null;
    getSecretBytes(): Uint8Array | null;
    getSeedBytes(): Uint8Array | null;
    getEncryptedData(): EncryptedData | null;
    getEncryptionType(): EncryptionType;
    getEncryptedSeedData(): EncryptedData | null;
    getCreationTimeSeconds(): number;
    setCreationTimeSeconds(creationTimeSeconds: number): void;
    encrypt(keyCrypter: KeyCrypter, aesKey: KeyParameter): Promise<DeterministicSeed>;
    private getMnemonicAsBytes;
    decrypt(crypter: KeyCrypter, passphrase: string, aesKey: KeyParameter): Promise<DeterministicSeed>;
    equals(o: any): boolean;
    hashCode(): number;
    check(): Promise<void>;
    getEntropyBytes(): Promise<Uint8Array>;
    getMnemonicCode(): string[] | null;
    private static decodeMnemonicCode;
}
//# sourceMappingURL=DeterministicSeed.d.ts.map