export declare class MatchLastdayResult {
    private price;
    private executedQuantity;
    private txhash;
    private tokenid;
    private basetokenid;
    private inserttime;
    private lastdayprice;
    private lastdayQuantity;
    constructor(txhash?: string, tokenid?: string, basetokenid?: string, price?: number, executedQuantity?: number, inserttime?: number, lastdayprice?: number, lastdayQuantity?: number);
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
    getLastdayprice(): number;
    setLastdayprice(lastdayprice: number): void;
    getLastdayQuantity(): number;
    setLastdayQuantity(lastdayQuantity: number): void;
}
//# sourceMappingURL=MatchLastdayResult.d.ts.map