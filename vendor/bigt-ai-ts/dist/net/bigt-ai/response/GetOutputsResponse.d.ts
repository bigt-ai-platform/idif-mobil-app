import { AbstractResponse } from "./AbstractResponse";
import { Token } from "../core/Token";
import { UTXO } from "../core/UTXO";
export declare class GetOutputsResponse extends AbstractResponse {
    private outputs;
    private tokennames;
    static create(outputs: UTXO[], tokennames: Record<string, Token>): GetOutputsResponse;
    getOutputs(): UTXO[] | null;
    getTokennames(): Record<string, Token> | null;
    setTokennames(tokennames: Record<string, Token> | null): void;
    setOutputs(outputs: UTXO[] | null): void;
}
//# sourceMappingURL=GetOutputsResponse.d.ts.map