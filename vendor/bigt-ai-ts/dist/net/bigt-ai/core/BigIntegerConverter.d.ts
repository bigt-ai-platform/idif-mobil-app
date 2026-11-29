declare class BigIntegerConverter {
    private value;
    constructor(value: bigint | string | number);
    private bitLength;
    private getInt;
    private getMagnitude;
    toByteArray(): Uint8Array;
    static fromByteArray(bytes: Uint8Array): BigIntegerConverter;
    getValue(): bigint;
    toString(radix?: number): string;
}
export declare function bigIntToBytes(value: bigint): Uint8Array;
export declare function bytesToBigInt(bytes: Uint8Array): bigint;
export declare function testValue(value: bigint): void;
export { BigIntegerConverter };
export declare function testSpecificIssue(): void;
//# sourceMappingURL=BigIntegerConverter.d.ts.map