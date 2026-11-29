/**
 * An unsynchronized implementation of ByteArrayOutputStream that will return the backing byte array if its length == size().
 * This avoids unneeded array copy where the BOS is simply being used to extract a byte array of known length from a
 * 'serialized to stream' method.
 * <p/>
 * Unless the final length can be accurately predicted the only performance this will yield is due to unsynchronized
 * methods.
 
 */
export declare class UnsafeByteArrayOutputStream {
    private buf;
    private count;
    constructor(size?: number);
    /**
     * Writes the specified byte to this byte array output stream.
     *
     * @param b the byte to be written.
     */
    write(b: number | Buffer | Uint8Array): void;
    /**
     * Writes <code>len</code> bytes from the specified byte array
     * starting at offset <code>off</code> to this byte array output stream.
     *
     * @param b   the data.
     * @param off the start offset in the data.
     * @param len the number of bytes to write.
     */
    writeBytes(b: Uint8Array, off: number, len: number): void;
    /**
     * Writes the complete contents of this byte array output stream to
     * the specified output stream argument, as if by calling the output
     * stream's write method using <code>out.write(buf, 0, count)</code>.
     *
     * @param out the output stream to which to write the data.
     */
    writeTo(out: any): void;
    /**
     * Resets the <code>count</code> field of this byte array output
     * stream to zero, so that all currently accumulated output in the
     * output stream is discarded. The output stream can be used again,
     * reusing the already allocated buffer space.
     *
     * @see java.io.ByteArrayInputStream#count
     */
    reset(): void;
    /**
     * Creates a newly allocated byte array. Its size is the current
     * size of this output stream and the valid contents of the buffer
     * have been copied into it.
     *
     * @return the current contents of this output stream, as a byte array.
     * @see java.io.ByteArrayOutputStream#size()
     */
    toByteArray(): Uint8Array;
    /**
     * Returns the current size of the buffer.
     *
     * @return the value of the <code>count</code> field, which is the number
     *         of valid bytes in this output stream.
     * @see java.io.ByteArrayOutputStream#count
     */
    size(): number;
    writeByte(byte: number): void;
    writeBoolean(val: boolean): void;
    writeInt(val: number): void;
    writeUInt32LE(val: number): void;
    writeLong(val: number): void;
    writeNBytesString(s: string | null | undefined): void;
    writeNBytes(bytes: Uint8Array | null | undefined): void;
    close(): void;
}
//# sourceMappingURL=UnsafeByteArrayOutputStream.d.ts.map