import { DataClass } from "./DataClass";
import { Sha256Hash } from "./Sha256Hash";
import { DataInputStream } from "../utils/DataInputStream";
export declare class SpentBlock extends DataClass {
    private blockHash;
    private confirmed;
    private spent;
    private spenderBlockHash;
    private time;
    setDefault(): void;
    getBlockHashHex(): string;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): SpentBlock;
    parse(buf: Uint8Array): SpentBlock;
    getBlockHash(): Sha256Hash | null;
    setBlockHash(blockHash: Sha256Hash | null): void;
    isConfirmed(): boolean;
    setConfirmed(confirmed: boolean): void;
    isSpent(): boolean;
    setSpent(spent: boolean): void;
    getSpenderBlockHash(): Sha256Hash | null;
    setSpenderBlockHash(spenderBlockHash: Sha256Hash | null): void;
    getTime(): number;
    setTime(time: number): void;
    hashCode(): number;
    equals(obj: any): boolean;
    toString(): string;
}
//# sourceMappingURL=SpentBlock.d.ts.map