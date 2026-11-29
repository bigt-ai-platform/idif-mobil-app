import { DataClass } from './DataClass.js';
import { Sha256Hash } from './Sha256Hash.js';
export declare class RewardInfo extends DataClass {
    private chainlength;
    private prevRewardHash;
    private blocks;
    private difficultyTargetReward;
    private ordermatchingResult;
    private miningResult;
    constructor(prevRewardHash?: Sha256Hash, difficultyTargetReward?: number, blocks?: Set<Sha256Hash>, chainlength?: number);
    private static readonly LARGEST_HASH;
    getWork(): bigint;
    getDifficultyTargetAsInteger(): bigint;
    setPrevRewardHash(prevRewardHash: Sha256Hash | null): void;
    getPrevRewardHash(): Sha256Hash | null;
    getBlocks(): Set<Sha256Hash>;
    setBlocks(blocks: Set<Sha256Hash>): void;
    getChainlength(): number;
    setChainlength(chainlength: number): void;
    getDifficultyTargetReward(): number;
    setDifficultyTargetReward(difficultyTargetReward: number): void;
    getMiningResult(): Sha256Hash | null;
    setMiningResult(miningResult: Sha256Hash | null): void;
    getOrdermatchingResult(): Sha256Hash | null;
    setOrdermatchingResult(ordermatchingResult: Sha256Hash | null): void;
    toByteArray(): Uint8Array;
    parseChecked(buf: Uint8Array): RewardInfo;
    parse(buf: Uint8Array): RewardInfo;
    toString(): string;
}
//# sourceMappingURL=RewardInfo.d.ts.map