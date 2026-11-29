import { AbstractResponse } from './AbstractResponse';
import { MatchLastdayResult } from '../ordermatch/MatchLastdayResult';
import { Token } from '../core/Token';
export declare class OrderTickerResponse extends AbstractResponse {
    private tickers;
    private tokennames;
    static createOrderRecordResponse(tickers: MatchLastdayResult[], tokennames: Map<string, Token>): OrderTickerResponse;
    getTickers(): MatchLastdayResult[] | null;
    setTickers(tickers: MatchLastdayResult[] | null): void;
    getTokennames(): Map<string, Token> | null;
    setTokennames(tokennames: Map<string, Token> | null): void;
}
//# sourceMappingURL=OrderTickerResponse.d.ts.map