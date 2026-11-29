/*
 * Evaluation of a block, variable in time and DAG formation and references.
 *   see SolidityState for usage of solid
 */
export class BlockEvaluation {
    constructor() {
    }
    // deep copy constructor
    static from(other) {
        const evaluation = new BlockEvaluation();
        evaluation.setBlockHash(other.blockHash);
        evaluation.setHeight(other.height);
        evaluation.setMilestone(other.milestone);
        evaluation.setMilestoneLastUpdateTime(other.milestoneLastUpdateTime);
        evaluation.setInsertTime(other.insertTime);
        evaluation.setSolid(other.solid);
        evaluation.setConfirmed(other.confirmed);
        return evaluation;
    }
    static buildInitial(block) {
        const currentTimeMillis = Date.now();
        return BlockEvaluation.build(block.getHash(), 0, -1, currentTimeMillis, currentTimeMillis, 0, false);
    }
    static build(blockhash, height, milestone, milestoneLastUpdateTime, insertTime, solid, confirmed) {
        const evaluation = new BlockEvaluation();
        evaluation.setBlockHash(blockhash);
        evaluation.setHeight(height);
        evaluation.setMilestone(milestone);
        evaluation.setMilestoneLastUpdateTime(milestoneLastUpdateTime);
        evaluation.setInsertTime(insertTime);
        evaluation.setSolid(solid);
        evaluation.setConfirmed(confirmed);
        return evaluation;
    }
    getBlockHash() {
        return this.blockHash;
    }
    setBlockHash(blockHash) {
        this.blockHash = blockHash;
    }
    getHeight() {
        return this.height;
    }
    setHeight(height) {
        this.height = height;
    }
    getMilestone() {
        return this.milestone;
    }
    setMilestone(milestone) {
        this.milestone = milestone;
    }
    getMilestoneLastUpdateTime() {
        return this.milestoneLastUpdateTime;
    }
    setMilestoneLastUpdateTime(milestoneLastUpdateTime) {
        this.milestoneLastUpdateTime = milestoneLastUpdateTime;
    }
    getInsertTime() {
        return this.insertTime;
    }
    setInsertTime(insertTime) {
        this.insertTime = insertTime;
    }
    getSolid() {
        return this.solid;
    }
    setSolid(solid) {
        this.solid = solid;
    }
    isConfirmed() {
        return this.confirmed;
    }
    setConfirmed(confirmed) {
        this.confirmed = confirmed;
    }
    toString() {
        return `BlockEvaluation [blockHash=${this.blockHash}, height=${this.height}, milestone=${this.milestone}
, milestoneLastUpdateTime=${this.milestoneLastUpdateTime}, insertTime=${this.insertTime}, solid=${this.solid}
, confirmed=${this.confirmed}]`;
    }
}
