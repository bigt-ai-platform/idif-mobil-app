import { PQKey } from '../crypto/pq/PQKey';
import { NetworkParameters } from '../params/NetworkParameters';
import { Message } from './Message';
export declare enum BloomUpdate {
    UPDATE_NONE = 0,
    UPDATE_ALL = 1,
    UPDATE_P2PUBKEY_ONLY = 2
}
export declare class BloomFilter extends Message {
    private static readonly MAX_FILTER_SIZE;
    private static readonly MAX_HASH_FUNCS;
    private static readonly E;
    private data;
    private hashFuncs;
    private nTweak;
    private nFlags;
    constructor(params: NetworkParameters, elements?: number, falsePositiveRate?: number, nTweak?: number, nFlags?: number);
    constructor(params: NetworkParameters, payload?: Uint8Array);
    static create(params: NetworkParameters, elements: number, falsePositiveRate: number, randomNonce: number, updateFlag?: BloomUpdate): BloomFilter;
    getFalsePositiveRate(elements: number): number;
    toString(): string;
    protected parse(): void;
    bitcoinSerializeToStream(stream: any): void;
    bitcoinSerialize(): Uint8Array;
    getMessageSize(): number;
    serialize(): Uint8Array;
    private static rotateLeft32;
    private static murmurHash3;
    contains(object: Uint8Array): boolean;
    insert(object: Uint8Array): void;
    private checkBitLE;
    private setBitLE;
    insertKey(key: PQKey): void;
    setMatchAll(): void;
    merge(filter: BloomFilter): void;
    matchesAll(): boolean;
    equals(other: any): boolean;
    hashCode(): number;
}
//# sourceMappingURL=BloomFilter.d.ts.map