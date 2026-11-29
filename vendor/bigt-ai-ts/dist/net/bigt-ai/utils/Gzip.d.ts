export declare class Gzip {
    private static readonly EMPTY_BYTE_ARRAY;
    private static readonly BUFFER_SIZE;
    static decompressOut(contentBytes: Uint8Array): Promise<Uint8Array>;
    static compress(data: Uint8Array): Promise<Uint8Array>;
    static decompress(data: Uint8Array): Promise<Uint8Array>;
}
//# sourceMappingURL=Gzip.d.ts.map