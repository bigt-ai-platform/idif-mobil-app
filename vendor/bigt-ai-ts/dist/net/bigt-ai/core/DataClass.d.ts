import { DataInputStream } from '../utils/DataInputStream';
export declare abstract class DataClass {
    version: number;
    toByteArray(): Uint8Array;
    protected parseDIS(dis: DataInputStream): DataClass;
    getVersion(): number;
    setVersion(version: number): void;
    hashCode(): number;
    equals(obj: any): boolean;
}
//# sourceMappingURL=DataClass.d.ts.map