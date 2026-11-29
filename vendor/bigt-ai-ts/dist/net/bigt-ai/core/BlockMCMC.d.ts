import { Sha256Hash } from './Sha256Hash';
export declare class BlockMCMC {
    private blockHash;
    private rating;
    private depth;
    private cumulativeWeight;
    constructor(blockHash?: Sha256Hash, rating?: number, depth?: number, cumulativeWeight?: number);
    static defaultBlockMCMC(blockHash: Sha256Hash): BlockMCMC;
    getBlockHash(): Sha256Hash | null;
    setBlockHash(blockHash: Sha256Hash | null): void;
    getRating(): number;
    setRating(rating: number): void;
    getDepth(): number;
    setDepth(depth: number): void;
    getCumulativeWeight(): number;
    setCumulativeWeight(cumulativeWeight: number): void;
    toString(): string;
}
//# sourceMappingURL=BlockMCMC.d.ts.map