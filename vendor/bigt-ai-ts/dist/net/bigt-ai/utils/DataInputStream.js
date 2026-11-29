;
export class DataInputStream {
    constructor(buffer) {
        this.buffer = buffer;
        this.position = 0;
    }
    read(buffer, offset, length) {
        const bytesToRead = Math.min(length, this.buffer.length - this.position);
        buffer.set(this.buffer.subarray(this.position, this.position + bytesToRead), offset);
        this.position += bytesToRead;
        return bytesToRead;
    }
    readBoolean() {
        return this.readByte() !== 0;
    }
    readByte() {
        const val = this.buffer[this.position];
        this.position += 1;
        return val;
    }
    readInt() {
        const val = (this.buffer[this.position] << 24) |
            (this.buffer[this.position + 1] << 16) |
            (this.buffer[this.position + 2] << 8) |
            this.buffer[this.position + 3];
        this.position += 4;
        return val;
    }
    readLong() {
        let val = 0n;
        for (let i = 0; i < 8; i++) {
            val = (val << 8n) | BigInt(this.buffer[this.position + i]);
        }
        this.position += 8;
        return Number(val);
    }
    readBytes(length) {
        const buf = this.buffer.slice(this.position, this.position + length);
        this.position += length;
        return buf;
    }
    readNBytesString() {
        const hasValue = this.readBoolean();
        if (hasValue) {
            const length = this.readInt();
            if (length < 0) {
                return null;
            }
            const buf = this.readBytes(length);
            return new TextDecoder().decode(buf);
        }
        return null;
    }
    close() {
        // No-op
    }
}
