export declare abstract class MessageDigestSpi {
    private tempArray?;
    protected engineGetDigestLength(): number;
    protected abstract engineUpdateByte(input: number): void;
    protected abstract engineUpdateBytes(input: Uint8Array, offset: number, len: number): void;
    protected engineUpdateBuffer(input: Uint8Array): void;
    protected abstract engineDigest(): Uint8Array;
    protected engineDigestInto(buf: Uint8Array, offset: number, len: number): number;
    protected abstract engineReset(): void;
    clone(): MessageDigestSpi;
}
//# sourceMappingURL=MessageDigestSpi.d.ts.map