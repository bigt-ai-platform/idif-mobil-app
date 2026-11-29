/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
export interface Digest {
    update(data: Uint8Array): void;
    digest(): Uint8Array;
    reset(): void;
    getDigestSize(): number;
}
export declare class SHA256Digest implements Digest {
    private hash;
    private _digestSize;
    constructor();
    update(data: Uint8Array): void;
    digest(): Uint8Array;
    reset(): void;
    getDigestSize(): number;
}
export declare class SHA512Digest implements Digest {
    private hash;
    private _digestSize;
    constructor();
    update(data: Uint8Array): void;
    digest(): Uint8Array;
    reset(): void;
    getDigestSize(): number;
}
export interface DerivationParameters {
}
export declare class KDFParameters implements DerivationParameters {
    private sharedSecret;
    private iv;
    constructor(sharedSecret: Uint8Array, iv: Uint8Array | null);
    getSharedSecret(): Uint8Array;
    getIV(): Uint8Array | null;
}
export declare class ISO18033KDFParameters implements DerivationParameters {
    private seed;
    constructor(seed: Uint8Array);
    getSeed(): Uint8Array;
}
export interface DigestDerivationFunction {
    init(param: DerivationParameters): void;
    getDigest(): Digest;
    generateBytes(out: Uint8Array, outOff: number, len: number): number;
}
export declare class ConcatKDFBytesGenerator implements DigestDerivationFunction {
    private counterStart;
    private digest;
    private shared;
    private iv;
    protected constructor(counterStart: number, digest: Digest);
    static create(digest: Digest): ConcatKDFBytesGenerator;
    init(param: DerivationParameters): void;
    getDigest(): Digest;
    generateBytes(out: Uint8Array, outOff: number, len: number): number;
}
//# sourceMappingURL=ConcatKDFBytesGenerator.d.ts.map