import { AbstractResponse } from './AbstractResponse';
import { Coin } from '../core/Coin';
import { Token } from '../core/Token';
import { UTXO } from '../core/UTXO';
export declare class GetBalancesResponse extends AbstractResponse {
    private outputs;
    private balance;
    private tokennames;
    static create(coinbalance: Coin[], outputs: UTXO[], tokennames: Map<string, Token>): GetBalancesResponse;
    getOutputs(): UTXO[] | null;
    getBalance(): Coin[] | null;
    getTokennames(): Map<string, Token> | null;
    setTokennames(tokennames: Map<string, Token> | null): void;
}
//# sourceMappingURL=GetBalancesResponse.d.ts.map