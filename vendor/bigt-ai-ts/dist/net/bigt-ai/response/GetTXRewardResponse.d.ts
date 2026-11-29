import { AbstractResponse } from './AbstractResponse';
import { TXReward } from '../core/TXReward';
export declare class GetTXRewardResponse extends AbstractResponse {
    private txReward;
    static create(txReward: TXReward): GetTXRewardResponse;
    getTxReward(): TXReward | null;
    setTxReward(txReward: TXReward | null): void;
}
//# sourceMappingURL=GetTXRewardResponse.d.ts.map