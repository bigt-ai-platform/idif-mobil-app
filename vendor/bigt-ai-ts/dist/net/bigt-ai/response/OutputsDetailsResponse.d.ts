import { AbstractResponse } from './AbstractResponse';
import { UTXO } from '../core/UTXO';
import { OutputsMulti } from '../core/OutputsMulti';
export declare class OutputsDetailsResponse extends AbstractResponse {
    private outputs;
    private outputsMultis;
    static create(outputs: UTXO): OutputsDetailsResponse;
    static create(outputsMultis: OutputsMulti[]): OutputsDetailsResponse;
    getOutputs(): UTXO | null;
    getOutputsMultis(): OutputsMulti[] | null;
}
//# sourceMappingURL=OutputsDetailsResponse.d.ts.map