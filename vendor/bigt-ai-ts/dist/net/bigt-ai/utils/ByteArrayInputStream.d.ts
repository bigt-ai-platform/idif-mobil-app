export declare class ByteArrayInputStream {
    private buffer;
    private position;
    constructor(buffer: Uint8Array);
    read(length: number): Uint8Array;
    readByte(): number;
    available(): number;
    close(): void;
}
//# sourceMappingURL=ByteArrayInputStream.d.ts.map