import { MessageDigest } from "./MessageDigest";
export declare class SHA256Digest extends MessageDigest {
    private hashBuffer;
    constructor();
    protected engineUpdateByte(input: number): void;
    protected engineUpdateBytes(input: Uint8Array, offset: number, len: number): void;
    protected engineDigest(): Uint8Array;
    protected engineReset(): void;
    protected engineGetDigestLength(): number;
    clone(): SHA256Digest;
    static getInstance(algorithm: string): SHA256Digest;
    static from(algorithm: string): SHA256Digest;
}
//# sourceMappingURL=SHA256Digest.d.ts.map