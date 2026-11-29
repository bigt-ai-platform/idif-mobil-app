export declare class Coin implements IMonetary, IComparable<Coin> {
    private static readonly serialVersionUID;
    value: bigint;
    tokenid: Uint8Array;
    private static _ZERO;
    private static _COIN;
    private static _SATOSHI;
    private static _NEGATIVE_SATOSHI;
    private static _FEE_DEFAULT;
    static get ZERO(): Coin;
    static get COIN(): Coin;
    static get SATOSHI(): Coin;
    static get NEGATIVE_SATOSHI(): Coin;
    static get FEE_DEFAULT(): Coin;
    private static getDefaultTokenIdForConstants;
    constructor(satoshis?: bigint, tokenid?: Uint8Array | string);
    private stringToByteArray;
    static fromJSON(json: any): Coin;
    static valueOf(satoshis: bigint, tokenid?: Uint8Array): Coin;
    static valueOfString(satoshis: bigint, tokenid?: string): Coin;
    static fromBigInteger(value: bigint, tokenid: Uint8Array): Coin;
    getValue(): bigint;
    setValue(value: bigint): void;
    getTokenHex(): string;
    private byteArrayToHex;
    add(value: Coin): Coin;
    plus(value: Coin): Coin;
    subtract(value: Coin): Coin;
    minus(value: Coin): Coin;
    multiply(factor: bigint | number): Coin;
    times(factor: bigint | number): Coin;
    divideBy(divisor: Coin): bigint;
    divide(divisor: bigint | number): Coin;
    isPositive(): boolean;
    isNegative(): boolean;
    isZero(): boolean;
    isBIG(): boolean;
    isGreaterThan(other: Coin): boolean;
    isLessThan(other: Coin): boolean;
    signum(): number;
    negate(): Coin;
    toString(): string;
    hashCode(): number;
    private stringHashCode;
    equals(obj: any): boolean;
    compareTo(other: Coin): number;
    getTokenid(): Uint8Array;
    toJSON(): {
        value: string;
        tokenid: string;
    };
}
interface IComparable<T> {
    compareTo(other: T): number;
}
interface IMonetary {
    getValue(): bigint;
}
export {};
//# sourceMappingURL=Coin.d.ts.map