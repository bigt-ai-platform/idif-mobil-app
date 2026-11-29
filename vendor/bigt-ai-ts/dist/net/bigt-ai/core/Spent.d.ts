import { DataClass } from './DataClass';
import { Sha256Hash } from './Sha256Hash';
import { DataInputStream } from '../utils/DataInputStream';
export declare class Spent extends DataClass {
    private confirmed;
    private spent;
    private spenderBlockHash;
    private time;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): Spent;
    parse(buf: Uint8Array): Spent;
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
    private static hashBytesToInt;
}
//# sourceMappingURL=Spent.d.ts.map