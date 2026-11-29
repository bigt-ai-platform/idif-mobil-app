/**
 * A variable-length encoded unsigned integer using Satoshi's encoding (a.k.a. "CompactSize").
 */
export declare class VarInt {
    readonly value: bigint;
    private readonly originallyEncodedSize;
    /**
     * Constructs a new VarInt with the given unsigned long value.
     *
     * @param value the unsigned long value (beware widening conversion of negatives!)
     */
    constructor(value: bigint | number | Uint8Array, offset?: number);
    /**
     * Constructs a new VarInt with the value parsed from the specified offset of the given buffer.
     *
     * @param buf the buffer containing the value
     * @param offset the offset of the value
     */
    static fromBuffer(buf: Uint8Array, offset: number): VarInt;
    /**
     * Returns the original number of bytes used to encode the value if it was
     * deserialized from a byte array, or the minimum encoded size if it was not.
     */
    getOriginalSizeInBytes(): number;
    /**
     * Returns the minimum encoded size of the value.
     */
    getSizeInBytes(): number;
    /**
     * Returns the minimum encoded size of the given unsigned long value.
     *
     * @param value the unsigned long value (beware widening conversion of negatives!)
     */
    static sizeOf(value: bigint | number): number;
    /**
     * Encodes the value into its minimal representation.
     *
     * @return the minimal encoded bytes of the value
     */
    encode(): Uint8Array;
}
//# sourceMappingURL=VarInt.d.ts.map