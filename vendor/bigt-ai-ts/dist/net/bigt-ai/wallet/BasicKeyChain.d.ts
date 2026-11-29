import { NetworkParameters } from "../params/NetworkParameters";
import { PQKey } from "../crypto/pq/PQKey";
import { BloomFilter } from "../core/BloomFilter";
export declare class BasicKeyChain {
    private params;
    private keys;
    constructor(params: NetworkParameters);
    importKeys(...keys: PQKey[]): number;
    getKeys(): PQKey[];
    removeKey(key: PQKey): boolean;
    findKeyFromPubHash(pubKeyHash: Uint8Array): PQKey | null;
    findKeyFromPubKey(pubkey: Uint8Array): PQKey | null;
    numKeys(): number;
    hasKey(key: PQKey): boolean;
    numBloomFilterEntries(): number;
    getEarliestKeyCreationTime(): number;
    getFilter(elementCount: number, falsePositiveRate: number, nTweak: number): BloomFilter;
    findKeysBefore(timestamp: number): PQKey[];
    findOldestKeyAfter(timestamp: number): PQKey | null;
}
//# sourceMappingURL=BasicKeyChain.d.ts.map