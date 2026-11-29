import { ECPoint } from '../core/ECPoint';
/**
 * A wrapper around ECPoint that delays decoding of the point for as long as possible. This is useful because point
 * encode/decode in Bouncy Castle is quite slow especially on Dalvik, as it often involves decompression/recompression.
 */
export declare class LazyECPoint {
    private readonly curve;
    private readonly bits;
    private point;
    constructor(curve: any, bits: Uint8Array);
    constructor(point: ECPoint);
    get(): ECPoint;
    getDetachedPoint(): ECPoint;
    isInfinity(): boolean;
    timesPow2(e: number): ECPoint;
    isNormalized(): boolean;
    isCompressed(): boolean;
    multiply(k: bigint): ECPoint;
    subtract(b: ECPoint): ECPoint;
    isValid(): boolean;
    equals(other: ECPoint): boolean;
    negate(): ECPoint;
    threeTimes(): ECPoint;
    getEncoded(compressed: boolean): Uint8Array;
    add(b: ECPoint): ECPoint;
    twicePlus(b: ECPoint): ECPoint;
    getCurve(): any;
    normalize(): ECPoint;
    twice(): ECPoint;
    equalsOther(o: any): boolean;
    hashCode(): number;
    private getCanonicalEncoding;
    private static bytesEqual;
}
//# sourceMappingURL=LazyECPoint.d.ts.map