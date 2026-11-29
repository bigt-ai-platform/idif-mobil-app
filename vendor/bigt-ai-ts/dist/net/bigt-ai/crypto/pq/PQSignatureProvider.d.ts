export interface PQKeyPair {
    algorithm: number;
    publicKey: Uint8Array;
    privateKey: Uint8Array;
}
export declare class UnsupportedOperationException extends Error {
    constructor(message: string);
}
export declare class BcPQSignatureProvider {
    supportedAlgorithms(): number[];
    generateKeyPair(algorithm: number, seed: Uint8Array): PQKeyPair;
    sign(algorithm: number, privateKey: Uint8Array, message: Uint8Array): Uint8Array;
    verify(algorithm: number, publicKey: Uint8Array, message: Uint8Array, signature: Uint8Array): boolean;
    private generateMLDSA;
    private generateSLHDSA;
}
//# sourceMappingURL=PQSignatureProvider.d.ts.map