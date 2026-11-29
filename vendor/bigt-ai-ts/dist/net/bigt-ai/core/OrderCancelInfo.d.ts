import { Sha256Hash } from './Sha256Hash';
import { DataInputStream } from '../utils/DataInputStream';
export declare class OrderCancelInfo {
    private blockHash;
    constructor(initialBlockHash?: Sha256Hash);
    getBlockHash(): Sha256Hash | null;
    setBlockHash(blockHash: Sha256Hash | null): void;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): OrderCancelInfo;
    parse(buf: Uint8Array): OrderCancelInfo;
    parseChecked(buf: Uint8Array): OrderCancelInfo;
}
//# sourceMappingURL=OrderCancelInfo.d.ts.map