export declare class MatchResult {
    private price;
    private executedQuantity;
    private txhash;
    private tokenid;
    private basetokenid;
    private inserttime;
    constructor(txhash?: string, tokenid?: string, basetokenid?: string, price?: number, executedQuantity?: number, inserttime?: number);
    getPrice(): number;
    setPrice(price: number): void;
    getExecutedQuantity(): number;
    setExecutedQuantity(executedQuantity: number): void;
    getTokenid(): string | null;
    setTokenid(tokenid: string | null): void;
    getInserttime(): number;
    setInserttime(inserttime: number): void;
    getTxhash(): string | null;
    setTxhash(txhash: string | null): void;
    getBasetokenid(): string | null;
    setBasetokenid(basetokenid: string | null): void;
    toString(): string;
}
//# sourceMappingURL=MatchResult.d.ts.map