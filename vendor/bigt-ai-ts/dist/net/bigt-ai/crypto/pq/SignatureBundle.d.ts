export declare const DEFAULT_SIGHASH_BYTE = 1;
export declare class SignatureBundle {
    readonly version: number;
    readonly entries: SignatureBundleEntry[];
    constructor(entries: SignatureBundleEntry[], version?: number);
    /** Encode as serialized bundle + trailing sighash byte (bitcoin-like format) */
    encodeToBitcoin(sighashByte?: number): Uint8Array;
    /** Decode from serialized bundle + trailing sighash byte */
    static decodeFromBitcoin(bytes: Uint8Array): {
        bundle: SignatureBundle;
        sighashByte: number;
    };
    getEntry(algorithm: number): SignatureBundleEntry | undefined;
    serialize(): Uint8Array;
    static deserialize(bytes: Uint8Array): SignatureBundle;
}
export declare class SignatureBundleEntry {
    readonly algorithm: number;
    readonly signature: Uint8Array;
    constructor(algorithm: number, signature: Uint8Array);
}
//# sourceMappingURL=SignatureBundle.d.ts.map