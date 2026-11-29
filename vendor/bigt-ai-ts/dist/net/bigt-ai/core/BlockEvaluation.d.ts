import { Sha256Hash } from './Sha256Hash';
import { Block } from './Block';
export declare class BlockEvaluation {
    private blockHash;
    private height;
    private milestone;
    private milestoneLastUpdateTime;
    private insertTime;
    private solid;
    private confirmed;
    constructor();
    static from(other: BlockEvaluation): BlockEvaluation;
    static buildInitial(block: Block): BlockEvaluation;
    static build(blockhash: Sha256Hash, height: number, milestone: number, milestoneLastUpdateTime: number, insertTime: number, solid: number, confirmed: boolean): BlockEvaluation;
    getBlockHash(): Sha256Hash;
    setBlockHash(blockHash: Sha256Hash): void;
    getHeight(): number;
    setHeight(height: number): void;
    getMilestone(): number;
    setMilestone(milestone: number): void;
    getMilestoneLastUpdateTime(): number;
    setMilestoneLastUpdateTime(milestoneLastUpdateTime: number): void;
    getInsertTime(): number;
    setInsertTime(insertTime: number): void;
    getSolid(): number;
    setSolid(solid: number): void;
    isConfirmed(): boolean;
    setConfirmed(confirmed: boolean): void;
    toString(): string;
}
//# sourceMappingURL=BlockEvaluation.d.ts.map