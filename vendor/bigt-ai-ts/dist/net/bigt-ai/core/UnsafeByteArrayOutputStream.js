import { Utils } from '../utils/Utils.js';
/**
 * An unsynchronized implementation of ByteArrayOutputStream that will return the backing byte array if its length == size().
 * This avoids unneeded array copy where the BOS is simply being used to extract a byte array of known length from a
 * 'serialized to stream' method.
 * <p/>
 * Unless the final length can be accurately predicted the only performance this will yield is due to unsynchronized
 * methods.
 
 */
export class UnsafeByteArrayOutputStream {
    constructor(size = 168) {
        this.count = 0;
        this.buf = new Uint8Array(size);
    }
    /**
     * Writes the specified byte to this byte array output stream.
     *
     * @param b the byte to be written.
     */
    write(b) {
        if (typeof b === 'number') {
            const newcount = this.count + 1;
            if (newcount > this.buf.length) {
                this.buf = Utils.copyOf(this.buf, Math.max(this.buf.length << 1, newcount));
            }
            this.buf[this.count] = b;
            this.count = newcount;
            // Debug: log single byte writes for tracing
            // (small overhead, acceptable for diagnosis)
            //   console.log(`UnsafeByteArrayOutputStream.write: wrote 1 byte, new size=${this.count}`);
        }
        else {
            // NOTE: do NOT use `instanceof Buffer` here — Buffer is a Node
            // global that is undefined in web bundles (and Uint8Array covers
            // Buffer in Node anyway, since Buffer extends Uint8Array).
            const buffer = b instanceof Uint8Array ? b : new Uint8Array(b);
            this.writeBytes(buffer, 0, buffer.length);
        }
    }
    /**
     * Writes <code>len</code> bytes from the specified byte array
     * starting at offset <code>off</code> to this byte array output stream.
     *
     * @param b   the data.
     * @param off the start offset in the data.
     * @param len the number of bytes to write.
     */
    writeBytes(b, off, len) {
        if ((off < 0) || (off > b.length) || (len < 0) ||
            ((off + len) > b.length) || ((off + len) < 0)) {
            throw new RangeError("IndexOutOfBoundsException");
        }
        else if (len === 0) {
            return;
        }
        const newcount = this.count + len;
        if (newcount > this.buf.length) {
            this.buf = Utils.copyOf(this.buf, Math.max(this.buf.length << 1, newcount));
        }
        this.buf.set(b.subarray(off, off + len), this.count);
        this.count = newcount;
        // Debug: log bulk writes for tracing
        // console.log(`UnsafeByteArrayOutputStream.writeBytes: wrote ${len} bytes, new size=${this.count}`);
    }
    /**
     * Writes the complete contents of this byte array output stream to
     * the specified output stream argument, as if by calling the output
     * stream's write method using <code>out.write(buf, 0, count)</code>.
     *
     * @param out the output stream to which to write the data.
     */
    writeTo(out) {
        out.write(this.buf, 0, this.count);
    }
    /**
     * Resets the <code>count</code> field of this byte array output
     * stream to zero, so that all currently accumulated output in the
     * output stream is discarded. The output stream can be used again,
     * reusing the already allocated buffer space.
     *
     * @see java.io.ByteArrayInputStream#count
     */
    reset() {
        this.count = 0;
    }
    /**
     * Creates a newly allocated byte array. Its size is the current
     * size of this output stream and the valid contents of the buffer
     * have been copied into it.
     *
     * @return the current contents of this output stream, as a byte array.
     * @see java.io.ByteArrayOutputStream#size()
     */
    toByteArray() {
        // Diagnostic: log internal state to detect truncation/return issues
        return Utils.copyOf(this.buf, this.count);
    }
    /**
     * Returns the current size of the buffer.
     *
     * @return the value of the <code>count</code> field, which is the number
     *         of valid bytes in this output stream.
     * @see java.io.ByteArrayOutputStream#count
     */
    size() {
        return this.count;
    }
    writeByte(byte) {
        this.write(byte);
    }
    writeBoolean(val) {
        this.writeByte(val ? 1 : 0);
    }
    writeInt(val) {
        this.writeByte((val >>> 24) & 0xFF);
        this.writeByte((val >>> 16) & 0xFF);
        this.writeByte((val >>> 8) & 0xFF);
        this.writeByte(val & 0xFF);
    }
    writeUInt32LE(val) {
        this.writeByte(val & 0xFF);
        this.writeByte((val >>> 8) & 0xFF);
        this.writeByte((val >>> 16) & 0xFF);
        this.writeByte((val >>> 24) & 0xFF);
    }
    writeLong(val) {
        this.writeInt(Math.floor(val / 0x100000000));
        this.writeInt(val & 0xFFFFFFFF);
    }
    writeNBytesString(s) {
        if (s === null || s === undefined) {
            this.writeBoolean(false);
        }
        else {
            this.writeBoolean(true);
            const encoder = new TextEncoder();
            const bytes = encoder.encode(s);
            this.writeInt(bytes.length);
            this.writeBytes(new Uint8Array(bytes), 0, bytes.length);
        }
    }
    writeNBytes(bytes) {
        if (bytes === null || bytes === undefined) {
            this.writeBoolean(false);
        }
        else {
            this.writeBoolean(true);
            this.writeInt(bytes.length);
            this.writeBytes(new Uint8Array(bytes), 0, bytes.length);
        }
    }
    close() {
        // No-op since we're just buffering in memory
    }
}
