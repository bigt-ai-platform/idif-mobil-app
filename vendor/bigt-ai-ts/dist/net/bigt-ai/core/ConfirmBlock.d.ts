import { Sha256Hash } from './Sha256Hash';
import { DataClass } from './DataClass';
import { DataInputStream } from '../utils/DataInputStream';
export declare class ConfirmBlock extends DataClass {
    private blockHash;
    private confirmed;
    private time;
    constructor();
    setDefault(): void;
    parseDIS(dis: DataInputStream): this;
    getBlockHash(): Sha256Hash | null;
    setBlockHash(blockHash: Sha256Hash | null): void;
    isConfirmed(): boolean;
    setConfirmed(confirmed: boolean): void;
    getTime(): number;
    setTime(time: number): void;
}
//# sourceMappingURL=ConfirmBlock.d.ts.map