import { EncryptedData } from './EncryptedData';
import { KeyParameter } from './KeyParameter';
import { Protos } from './Protos';
export declare class KeyCrypter {
    encrypt(plainBytes: Uint8Array, aesKey: KeyParameter): EncryptedData;
    decrypt(encryptedData: EncryptedData, aesKey: KeyParameter): Uint8Array;
    getUnderstoodEncryptionType(): Protos.Wallet.EncryptionType;
}
export declare class KeyCrypterException extends Error {
    constructor(message?: string);
}
//# sourceMappingURL=KeyCrypter.d.ts.map