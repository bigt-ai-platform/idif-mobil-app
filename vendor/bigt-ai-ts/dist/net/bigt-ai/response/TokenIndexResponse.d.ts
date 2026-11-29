import { AbstractResponse } from './AbstractResponse';
import { Sha256Hash } from '../core/Sha256Hash';
export declare class TokenIndexResponse extends AbstractResponse {
    private tokenindex;
    private blockhash;
    getTokenindex(): number;
    getBlockhash(): Sha256Hash | null;
    static createTokenSerialIndexResponse(tokenindex: number, blockhash: Sha256Hash): TokenIndexResponse;
}
//# sourceMappingURL=TokenIndexResponse.d.ts.map