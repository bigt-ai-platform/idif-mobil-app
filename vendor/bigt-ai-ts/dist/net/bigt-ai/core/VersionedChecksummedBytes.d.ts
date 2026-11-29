export declare class VersionedChecksummedBytes {
    protected version: number;
    protected bytes: Uint8Array;
    constructor(encoded: string);
    constructor(version: number, bytes: Uint8Array);
    toBase58(): string;
    toString(): string;
    hashCode(): number;
    equals(o: any): boolean;
    clone(): VersionedChecksummedBytes;
    compareTo(o: VersionedChecksummedBytes): number;
    static fromBase58(base58: string): VersionedChecksummedBytes;
    getVersion(): number;
    getBytes(): Uint8Array;
}
//# sourceMappingURL=VersionedChecksummedBytes.d.ts.map