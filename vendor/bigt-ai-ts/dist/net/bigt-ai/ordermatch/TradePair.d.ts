export declare class TradePair implements Comparable<TradePair> {
    private orderToken;
    private orderBaseToken;
    private paar;
    constructor(orderToken: string, orderBaseToken: string);
    hashCode(): number;
    equals(obj: any): boolean;
    getOrderToken(): string;
    setOrderToken(orderToken: string): void;
    getOrderBaseToken(): string;
    setOrderBaseToken(orderBaseToken: string): void;
    getPaar(): string;
    setPaar(paar: string): void;
    compareTo(other: TradePair): number;
    private stringHashCode;
    toString(): string;
}
interface Comparable<T> {
    compareTo(other: T): number;
}
export {};
//# sourceMappingURL=TradePair.d.ts.map