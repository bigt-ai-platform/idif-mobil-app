import { AbstractResponse } from './AbstractResponse';
import { BlockEvaluationDisplay } from '../core/BlockEvaluationDisplay';
export declare class GetBlockEvaluationsResponse extends AbstractResponse {
    private evaluations;
    static create(evaluations: BlockEvaluationDisplay[]): GetBlockEvaluationsResponse;
    getEvaluations(): BlockEvaluationDisplay[] | null;
}
//# sourceMappingURL=GetBlockEvaluationsResponse.d.ts.map