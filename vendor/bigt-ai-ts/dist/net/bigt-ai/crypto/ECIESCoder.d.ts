export declare class ECIESCoder {
    /**
     * Encrypts data using the recipient's public key (ECKey).
     * @param pubKeyPoint The public key point (Buffer or Uint8Array)
     * @param data The data to encrypt (Buffer or Uint8Array)
     * @returns The encrypted data (Buffer)
     */
    static encrypt(pubKeyPoint: Uint8Array, data: Uint8Array): Promise<Uint8Array>;
    /**
     * Decrypts data using the recipient's private key (Buffer or Uint8Array)
     * @param privKey The private key (Buffer or Uint8Array)
     * @param encrypted The encrypted data (Buffer or Uint8Array)
     * @returns The decrypted data (Buffer)
     */
    static decrypt(privKey: Uint8Array, encrypted: Uint8Array): Promise<Uint8Array>;
}
//# sourceMappingURL=ECIESCoder.d.ts.map