/**
 * <p>An instance of EncryptedData is a holder for an initialization vector and encrypted bytes. It is typically
 * used to hold encrypted private key bytes.</p>
 *
 * <p>The initialisation vector is random data that is used to initialise the AES block cipher when the
 * private key bytes were encrypted. You need these for decryption.</p>
 */
export declare class EncryptedData {
    readonly initialisationVector: Uint8Array;
    readonly encryptedBytes: Uint8Array;
    constructor(initialisationVector: Uint8Array, encryptedBytes: Uint8Array);
    equals(o: any): boolean;
    hashCode(): number;
    toString(): string;
}
//# sourceMappingURL=EncryptedData.d.ts.map