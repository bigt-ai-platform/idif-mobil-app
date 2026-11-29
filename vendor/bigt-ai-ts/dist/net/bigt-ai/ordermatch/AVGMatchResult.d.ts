import { MatchResult } from './MatchResult';
export declare class AVGMatchResult extends MatchResult {
    private avgprice;
    private matchday;
    private hignprice;
    private lowprice;
    getAvgprice(): string | null;
    setAvgprice(avgprice: string | null): void;
    getMatchday(): string | null;
    setMatchday(matchday: string | null): void;
    getHignprice(): number;
    setHignprice(hignprice: number): void;
    getLowprice(): number;
    setLowprice(lowprice: number): void;
}
//# sourceMappingURL=AVGMatchResult.d.ts.map