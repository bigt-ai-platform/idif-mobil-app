export interface ECDHEncryptedData {
    ephemeralPubKey: Uint8Array;
    iv: Uint8Array;
    ciphertext: Uint8Array;
}
export declare class ECDH {
    static deriveSharedSecret(myPrivKey: Uint8Array, peerPubKey: Uint8Array): Uint8Array;
    static deriveSharedSecretFromDid(myPrivKey: Uint8Array, peerDid: string): Uint8Array;
    static encrypt(recipientPubKey: Uint8Array, data: Uint8Array): ECDHEncryptedData;
    static decrypt(myPrivKey: Uint8Array, encrypted: ECDHEncryptedData): Uint8Array;
    static serialize(encrypted: ECDHEncryptedData): Uint8Array;
    static deserialize(data: Uint8Array): ECDHEncryptedData;
    static serializeToHex(encrypted: ECDHEncryptedData): string;
    static deserializeFromHex(hex: string): ECDHEncryptedData;
}
//# sourceMappingURL=ECDH.d.ts.map