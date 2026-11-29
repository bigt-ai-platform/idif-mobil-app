import { MessageDigestSpi } from "./MessageDigestSpi";
export declare abstract class MessageDigest extends MessageDigestSpi {
    protected algorithm: string;
    protected state: number;
    protected provider?: any;
    protected constructor(algorithm: string, provider?: any);
    updateByte(input: number): void;
    update(input: Uint8Array, offset?: number, len?: number): void;
    updateBuffer(input: Uint8Array): void;
    digest(): Uint8Array;
    digestInto(buf: Uint8Array, offset: number, len: number): number;
    digestBytes(input: Uint8Array): Uint8Array;
    reset(): void;
    getAlgorithm(): string;
    getDigestLength(): number;
    clone(): MessageDigest;
    toString(): string;
    static isEqual(digesta: Uint8Array, digestb: Uint8Array): boolean;
    /**
     * Returns a MessageDigest object that implements the specified digest algorithm.
     *
     * @param algorithm the name of the algorithm requested
     * @return a MessageDigest object that implements the specified algorithm
     * @throws Error if no implementation for the specified algorithm is available
     */
    static getInstance(algorithm: string): MessageDigest;
    /**
     * Creates a MessageDigest instance for the specified algorithm.
     * This is a TypeScript translation of the Java MessageDigest.from() method.
     *
     * @param algorithm the name of the algorithm requested
     * @return a MessageDigest object that implements the specified algorithm
     * @throws Error if no implementation for the specified algorithm is available
     */
    static from(algorithm: string): MessageDigest;
}
//# sourceMappingURL=MessageDigest.d.ts.map