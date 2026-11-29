import { AbstractResponse } from './AbstractResponse';
import { TXReward } from '../core/TXReward';
export declare class GetTXRewardListResponse extends AbstractResponse {
    private txReward;
    static create(txReward: TXReward[]): GetTXRewardListResponse;
    getTxReward(): TXReward[] | null;
    setTxReward(txReward: TXReward[] | null): void;
}
//# sourceMappingURL=GetTXRewardListResponse.d.ts.map