import { Sha256Hash } from './Sha256Hash';
import { DataInputStream } from '../utils/DataInputStream';
export declare class ContractEventCancelInfo {
    private blockHash;
    constructor(initialBlockHash?: Sha256Hash);
    getBlockHash(): Sha256Hash | null;
    setBlockHash(blockHash: Sha256Hash | null): void;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): ContractEventCancelInfo;
    parse(buf: Uint8Array): ContractEventCancelInfo;
    parseChecked(buf: Uint8Array): ContractEventCancelInfo;
}
//# sourceMappingURL=ContractEventCancelInfo.d.ts.map