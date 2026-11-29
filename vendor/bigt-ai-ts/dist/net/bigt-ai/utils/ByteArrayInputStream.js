;
export class ByteArrayInputStream {
    constructor(buffer) {
        this.position = 0;
        this.buffer = buffer;
    }
    read(length) {
        const result = this.buffer.slice(this.position, this.position + length);
        this.position += length;
        return result;
    }
    readByte() {
        const result = this.buffer[this.position];
        this.position += 1;
        return result;
    }
    available() {
        return this.buffer.length - this.position;
    }
    close() {
        // Nothing to do
    }
}
