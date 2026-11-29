import { SpentBlock } from './SpentBlock';
import { Sha256Hash } from './Sha256Hash';
import { DataInputStream } from '../utils/DataInputStream';
export declare class TXReward extends SpentBlock {
    private prevBlockHash;
    private difficulty;
    private chainLength;
    constructor(hash?: Sha256Hash, confirmed?: boolean, spent?: boolean, prevBlockHash?: Sha256Hash, spenderblockhash?: Sha256Hash, difficulty?: number, chainLength?: number);
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): SpentBlock;
    getDifficulty(): number;
    setDifficulty(difficulty: number): void;
    getChainLength(): number;
    setChainLength(chainLength: number): void;
    getPrevBlockHash(): Sha256Hash | null;
    setPrevBlockHash(prevBlockHash: Sha256Hash | null): void;
    toString(): string;
    hashCode(): number;
    equals(obj: any): boolean;
}
//# sourceMappingURL=TXReward.d.ts.map