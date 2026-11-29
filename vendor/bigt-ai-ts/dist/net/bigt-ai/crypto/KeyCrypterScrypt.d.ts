import { EncryptionType } from './EncryptableItem';
import { KeyParameter, KeyCrypter } from './KeyCrypter';
import { EncryptedData } from './EncryptedData';
export interface ScryptParameters {
    N: number;
    r: number;
    p: number;
    salt: Uint8Array;
}
export declare class KeyCrypterScrypt implements KeyCrypter {
    getUnderstoodEncryptionType(): EncryptionType;
    static readonly KEY_LENGTH = 32;
    static readonly BLOCK_LENGTH = 16;
    static readonly SALT_LENGTH = 8;
    private readonly scryptParameters;
    constructor(params?: Partial<ScryptParameters> & {
        salt?: Uint8Array;
    });
    static randomSalt(): Uint8Array;
    deriveKey(password: string): Promise<KeyParameter>;
    /**
     * Derives the AES key exactly like the legacy Java `KeyCrypterScrypt`: the
     * password is first converted with {@link convertToByteArray} (UTF-16BE, two
     * bytes per char), NOT UTF-8. Password-protected old-format `.wallet`
     * protobuf files written by the legacy Java clients can only be decrypted
     * with this derivation, so the `.wallet` import path must use it instead of
     * {@link deriveKey}.
     */
    deriveKeyJava(password: string): Promise<KeyParameter>;
    private deriveKeyFromBytes;
    encrypt(plainBytes: Uint8Array, aesKey: KeyParameter): Promise<EncryptedData>;
    decrypt(data: EncryptedData, aesKey: KeyParameter): Promise<Uint8Array>;
    getScryptParameters(): ScryptParameters;
    static convertToByteArray(str: string): Uint8Array;
    toString(): string;
    equals(other: KeyCrypter): boolean;
    hashCode(): number;
}
//# sourceMappingURL=KeyCrypterScrypt.d.ts.map