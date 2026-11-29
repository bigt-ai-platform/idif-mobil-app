/**
 * Base58 encoding/decoding
 */
export declare class Base58 {
    private static readonly ALPHABET;
    private static readonly BASE;
    /**
     * Encodes a byte array to Base58 string
     */
    static encode(input: Uint8Array): string;
    /**
     * Decodes a Base58 string to a big integer
     */
    static decodeToBigInteger(input: string): bigint;
    /**
     * Converts a Uint8Array to a hexadecimal string
     */
    static toHexString(bytes: Uint8Array): string;
    /**
     * Decodes a Base58 string to a byte array
     */
    static decode(input: string): Uint8Array;
    /**
     * Decodes a Base58 string and verifies the checksum
     */
    static decodeChecked(input: string): Uint8Array;
}
//# sourceMappingURL=Base58.d.ts.map