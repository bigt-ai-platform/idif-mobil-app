import { Sha256Hash } from './Sha256Hash';
import { SpentBlock } from './SpentBlock';
/**
 *
 */
export declare class ContractEventCancel extends SpentBlock {
    private eventBlockHash;
    constructor(eventBlockHash?: Sha256Hash);
    getEventBlockHash(): Sha256Hash | null;
    setEventBlockHash(eventBlockHash: Sha256Hash | null): void;
}
//# sourceMappingURL=ContractEventCancel.d.ts.map