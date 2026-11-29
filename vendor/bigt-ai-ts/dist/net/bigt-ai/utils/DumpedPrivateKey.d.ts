import { NetworkParameters } from '../params/NetworkParameters';
import { VersionedChecksummedBytes } from '../core/VersionedChecksummedBytes.js';
import { PQKey } from '../crypto/pq/PQKey';
export declare class DumpedPrivateKey extends VersionedChecksummedBytes {
    compressed: boolean;
    network: NetworkParameters | null;
    constructor(params: NetworkParameters, keyBytes: Uint8Array, compressed: boolean);
    constructor(params: NetworkParameters | null, encoded: string);
    constructor(encoded: string);
    private static encode;
    getKey(): PQKey;
    clone(): DumpedPrivateKey;
    toBase58(): string;
}
//# sourceMappingURL=DumpedPrivateKey.d.ts.map