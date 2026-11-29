/**
 * Exception indicating invalid base-encoded input encountered while decoding.
 */
export declare class DecodingException extends Error {
    constructor(message: string);
}
/**
 * A binary encoding scheme for reversibly translating between byte sequences and printable ASCII
 * strings.
 */
export declare abstract class BaseEncoding {
    protected static StringBuilder: {
        new (): {
            parts: string[];
            append(s: string): /*elided*/ any;
            toString(): string;
        };
    };
    /**
     * Encodes the specified byte array, and returns the encoded `String`.
     */
    encode(bytes: Uint8Array): string;
    /**
     * Encodes the specified range of the specified byte array, and returns the encoded `String`.
     */
    encode(bytes: Uint8Array, off: number, len: number): string;
    private static extract;
    /**
     * Determines whether the specified character sequence is a valid encoded string according to this
     * encoding.
     */
    abstract canDecode(chars: string): boolean;
    /**
     * Decodes the specified character sequence, and returns the resulting `Uint8Array`.
     */
    decode(chars: string): Uint8Array;
    /**
     * Decodes the specified character sequence, and returns the resulting `Uint8Array`.
     * @throws DecodingException if the input is not a valid encoded string
     */
    decodeChecked(chars: string): Uint8Array;
    abstract maxEncodedSize(bytes: number): number;
    abstract encodeTo(target: {
        append(s: string): any;
    }, bytes: Uint8Array, off: number, len: number): void;
    abstract maxDecodedSize(chars: number): number;
    abstract decodeTo(target: Uint8Array, chars: string): number;
    trimTrailingPadding(chars: string): string;
    abstract omitPadding(): BaseEncoding;
    abstract withPadChar(padChar: string): BaseEncoding;
    abstract withSeparator(separator: string, n: number): BaseEncoding;
    abstract upperCase(): BaseEncoding;
    abstract lowerCase(): BaseEncoding;
    abstract ignoreCase(): BaseEncoding;
    private static BASE64_INSTANCE;
    static base64(): BaseEncoding;
    private static BASE64_URL_INSTANCE;
    static base64Url(): BaseEncoding;
    private static BASE32_INSTANCE;
    static base32(): BaseEncoding;
    private static BASE32_HEX_INSTANCE;
    static base32Hex(): BaseEncoding;
    private static BASE16_INSTANCE;
    static base16(): BaseEncoding;
}
//# sourceMappingURL=BaseEncoding.d.ts.map