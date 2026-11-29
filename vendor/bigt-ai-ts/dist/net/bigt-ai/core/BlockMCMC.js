/*
 * Evaluation of block, variable in time
 */
export class BlockMCMC {
    constructor(blockHash, rating, depth, cumulativeWeight) {
        // Hash of corresponding block
        this.blockHash = null;
        // Percentage of MCMC selected tips approving this block
        this.rating = 0;
        // Longest path to tip
        this.depth = 0;
        // Count of indirect approver blocks
        this.cumulativeWeight = 0;
        if (blockHash !== undefined) {
            this.blockHash = blockHash;
            this.rating = rating !== undefined ? rating : 0;
            this.depth = depth !== undefined ? depth : 0;
            this.cumulativeWeight = cumulativeWeight !== undefined ? cumulativeWeight : 0;
        }
    }
    static defaultBlockMCMC(blockHash) {
        return new BlockMCMC(blockHash, 0, 0, 1);
    }
    getBlockHash() {
        return this.blockHash;
    }
    setBlockHash(blockHash) {
        this.blockHash = blockHash;
    }
    getRating() {
        return this.rating;
    }
    setRating(rating) {
        this.rating = rating;
    }
    getDepth() {
        return this.depth;
    }
    setDepth(depth) {
        this.depth = depth;
    }
    getCumulativeWeight() {
        return this.cumulativeWeight;
    }
    setCumulativeWeight(cumulativeWeight) {
        this.cumulativeWeight = cumulativeWeight;
    }
    toString() {
        return `BlockMCMC [blockHash=${this.blockHash}, rating=${this.rating}, depth=${this.depth}, cumulativeWeight=${this.cumulativeWeight}]`;
    }
}
