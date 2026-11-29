export declare class ECPoint {
    private pubKey;
    private compressed;
    constructor(pubKey: Uint8Array);
    static decodePoint(encoded: Uint8Array): ECPoint;
    static fromPrivate(priv: bigint, compressed?: boolean): ECPoint;
    encode(compressed?: boolean): Uint8Array;
    decompress(): ECPoint;
    getX(): bigint;
    getY(): bigint;
    add(other: ECPoint): ECPoint;
    multiply(k: bigint): ECPoint;
    negate(): ECPoint;
    isInfinity(): boolean;
    equals(other: any): boolean;
    hashCode(): number;
    getDetachedPoint(): ECPoint;
    isNormalized(): boolean;
    setCompressed(compressed: boolean): void;
    getCompressed(): boolean;
    isCompressed(): boolean;
    isValid(): boolean;
    twice(): ECPoint;
    twicePlus(b: ECPoint): ECPoint;
    threeTimes(): ECPoint;
    getCurve(): any;
    normalize(): ECPoint;
}
//# sourceMappingURL=ECPoint.d.ts.map