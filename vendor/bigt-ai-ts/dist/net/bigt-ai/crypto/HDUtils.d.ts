import { ChildNumber } from './ChildNumber';
import { PQKey } from '../crypto/pq/PQKey';
export declare class HDUtils {
    static formatPath(path: ChildNumber[]): string;
    static append(path: ChildNumber[], childNumber: ChildNumber): ChildNumber[];
    static hmacSha512(key: string | Uint8Array, data: Uint8Array): Uint8Array;
    static hmacSha512Bytes(chainCode: Uint8Array, data: Uint8Array): Uint8Array;
    static toCompressed(key: PQKey | Uint8Array): Uint8Array;
    static longTo4ByteArray(n: number): Uint8Array;
    static parsePath(path: string): ChildNumber[];
}
//# sourceMappingURL=HDUtils.d.ts.map