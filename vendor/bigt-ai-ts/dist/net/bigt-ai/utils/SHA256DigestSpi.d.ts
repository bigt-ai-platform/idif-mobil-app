import { MessageDigestSpi } from './MessageDigestSpi';
export declare class SHA256DigestSpi extends MessageDigestSpi {
    private hashBuffer;
    protected engineUpdateByte(input: number): void;
    protected engineUpdateBytes(input: Uint8Array, offset: number, len: number): void;
    protected engineDigest(): Uint8Array;
    protected engineReset(): void;
    protected engineGetDigestLength(): number;
}
//# sourceMappingURL=SHA256DigestSpi.d.ts.map