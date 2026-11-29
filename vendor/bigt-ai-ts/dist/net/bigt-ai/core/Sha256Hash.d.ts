/**
 * A Sha256Hash just wraps a byte[] so that equals and hashcode work correctly, allowing it to be used as keys in a
 * map. It also checks that the length is correct and provides a bit more type safety.
 */
export declare class Sha256Hash {
    private static readonly serialVersionUID;
    static readonly LENGTH = 32;
    static readonly ZERO_HASH: Sha256Hash;
    private bytes;
    /**
     * Use {@link #wrap(byte[])} instead.
     */
    constructor(rawHashBytes: Uint8Array);
    static wrap(rawHashBytes: Uint8Array): Sha256Hash;
    static wrapString(hexString: string): Sha256Hash;
    /**
     * Creates a new instance that wraps the given hash value, but with byte order reversed.
     *
     * @param rawHashBytes the raw hash bytes to wrap
     * @return a new instance
     * @throws IllegalArgumentException if the given array length is not exactly 32
     */
    static wrapReversed(rawHashBytes: Uint8Array): Sha256Hash;
    /**
     * Returns a new instance containing the calculated (one-time) hash of the given bytes.
     *
     * @param contents the bytes on which the hash value is calculated
     * @return a new instance containing the calculated (one-time) hash
     */
    static of(contents: Uint8Array): Sha256Hash;
    /**
     * Creates a new instance containing the hash of the calculated hash of the given bytes.
     *
     * @param contents the bytes on which the hash value is calculated
     * @return a new instance containing the calculated (two-time) hash
     */
    static twiceOf(contents: Uint8Array): Sha256Hash;
    /**
     * Returns the internal byte array as a Buffer.
     */
    getBuffer(): Uint8Array;
    /**
     * Returns a new SHA-256 MessageDigest instance.
     * <p>
     * This is a convenience method which wraps the checked
     * exception that can never occur with a RuntimeException.
     *
     * @return a new SHA-256 MessageDigest instance
     */
    private static newDigest;
    /**
     * Calculates the SHA-256 hash of the given bytes.
     *
     * @param input the bytes to hash
     * @return the hash (in big-endian order)
     */
    static hash(input: Uint8Array): Uint8Array;
    /**
     * Calculates the SHA-256 hash of the given byte range.
     *
     * @param input the array containing the bytes to hash
     * @param offset the offset within the array of the bytes to hash
     * @param length the number of bytes to hash
     * @return the hash (in big-endian order)
     */
    static hashRange(input: Uint8Array, offset: number, length: number): Uint8Array;
    /**
     * Calculates the SHA-256 hash of the given bytes,
     * and then hashes the resulting hash again.
     *
     * @param input the bytes to hash
     * @return the double-hash (in big-endian order)
     */
    static hashTwice(input: Uint8Array): Uint8Array;
    /**
     * Calculates the SHA-256 hash of the given byte range,
     * and then hashes the resulting hash again.
     *
     * @param input the array containing the bytes to hash
     * @param offset the offset within the array of the bytes to hash
     * @param length the number of bytes to hash
     * @return the double-hash (in big-endian order)
     */
    static hashTwiceRange(input: Uint8Array, offset: number, length: number): Uint8Array;
    /**
     * Calculates the hash of hash on the given byte ranges. This is equivalent to
     * concatenating the two ranges and then passing the result to {@link #hashTwice(byte[])}.
     */
    static hashTwiceRanges(input1: Uint8Array, offset1: number, length1: number, input2: Uint8Array, offset2: number, length2: number): Uint8Array;
    equals(other: Sha256Hash): boolean;
    /**
     * Returns the last four bytes of the wrapped hash. This should be unique enough to be a suitable hash code even for
     * blocks, where the goal is to try and get the first bytes to be zeros (i.e. the value as a big integer lower
     * than the target value).
     */
    hashCode(): number;
    toString(): string;
    /**
     * Returns the bytes interpreted as a positive integer.
     */
    toBigInteger(): bigint;
    /**
     * Returns the internal byte array, without defensively copying. Therefore do NOT modify the returned array.
     */
    getBytes(): Uint8Array;
    /**
     * Returns a reversed copy of the internal byte array.
     */
    getReversedBytes(): Uint8Array;
    compareTo(other: Sha256Hash): number;
}
//# sourceMappingURL=Sha256Hash.d.ts.map