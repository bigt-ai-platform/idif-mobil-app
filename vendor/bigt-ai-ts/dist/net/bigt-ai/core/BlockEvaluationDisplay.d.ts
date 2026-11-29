import { BlockEvaluation } from './BlockEvaluation';
import { BlockType } from './BlockType';
import { BlockMCMC } from './BlockMCMC';
import { Sha256Hash } from './Sha256Hash';
export declare class BlockEvaluationDisplay extends BlockEvaluation {
    private blockType;
    private latestchainnumber;
    private mcmc;
    private totalrating;
    setMcmcWithDefault(mcmc: BlockMCMC | null): void;
    constructor(other?: BlockEvaluation);
    getBlockType(): BlockType | null;
    setBlockType(blockType: BlockType | null): void;
    static build(blockhash: Sha256Hash, height: number, milestone: number, milestoneLastUpdateTime: number, insertTime: number, solid: number, confirmed: boolean): BlockEvaluationDisplay;
    static buildDisplay(blockhash: Sha256Hash, height: number, milestone: number, milestoneLastUpdateTime: number, insertTime: number, blocktype: number, solid: number, confirmed: boolean, latestchainnumber: number): BlockEvaluationDisplay;
    setBlockTypeInt(blocktype: number): void;
    setNormalizeRating(): void;
    getLatestchainnumber(): number;
    setLatestchainnumber(latestchainnumber: number): void;
    getMcmc(): BlockMCMC | null;
    setMcmc(mcmc: BlockMCMC | null): void;
    getTotalrating(): number;
    setTotalrating(totalrating: number): void;
    toString(): string;
}
//# sourceMappingURL=BlockEvaluationDisplay.d.ts.map