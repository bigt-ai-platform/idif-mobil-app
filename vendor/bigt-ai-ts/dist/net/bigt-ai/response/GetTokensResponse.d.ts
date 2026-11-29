import { AbstractResponse } from './AbstractResponse';
import { Token } from '../core/Token';
export declare class GetTokensResponse extends AbstractResponse {
    private tokens;
    private amountMap;
    static create(tokens: Token[], amountMap?: Map<string, string>): GetTokensResponse;
    getTokens(): Token[] | null;
    getAmountMap(): Map<string, string> | null;
}
//# sourceMappingURL=GetTokensResponse.d.ts.map