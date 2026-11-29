export declare class DataInputStream {
    private buffer;
    private position;
    constructor(buffer: Uint8Array);
    read(buffer: Uint8Array, offset: number, length: number): number;
    readBoolean(): boolean;
    readByte(): number;
    readInt(): number;
    readLong(): number;
    readBytes(length: number): Uint8Array;
    readNBytesString(): string | null;
    close(): void;
}
//# sourceMappingURL=DataInputStream.d.ts.map