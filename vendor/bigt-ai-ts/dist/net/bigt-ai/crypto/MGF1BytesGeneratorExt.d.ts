import { DerivationFunction, DerivationParameters } from './IESEngine';
import { Digest } from './ConcatKDFBytesGenerator';
export declare class MGFParameters implements DerivationParameters {
    seed: Uint8Array;
    constructor(seed: Uint8Array);
}
/**
 * This class is borrowed from spongycastle project
 * The only change made is addition of 'counterStart' parameter to
 * conform to Crypto++ capabilities
 */
export declare class MGF1BytesGeneratorExt implements DerivationFunction {
    private digest;
    private seed;
    private hLen;
    private counterStart;
    constructor(digest: Digest, counterStart: number);
    init(param: DerivationParameters): void;
    getDigest(): Digest;
    private ItoOSP;
    generateBytes(out: Uint8Array, outOff: number, len: number): number;
}
//# sourceMappingURL=MGF1BytesGeneratorExt.d.ts.map