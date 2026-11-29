import { MessageDigest } from "./MessageDigest.js";
import { sha256 } from "@noble/hashes/sha256";
export class SHA256Digest extends MessageDigest {
    constructor() {
        super("SHA-256");
        this.hashBuffer = [];
    }
    engineUpdateByte(input) {
        this.hashBuffer.push(new Uint8Array([input]));
    }
    engineUpdateBytes(input, offset, len) {
        this.hashBuffer.push(input.subarray(offset, offset + len));
    }
    engineDigest() {
        // Flatten all buffers into a single Uint8Array
        const totalLength = this.hashBuffer.reduce((sum, buf) => sum + buf.length, 0);
        const combinedBuffer = new Uint8Array(totalLength);
        let offset = 0;
        for (const buffer of this.hashBuffer) {
            combinedBuffer.set(buffer, offset);
            offset += buffer.length;
        }
        const hashResult = sha256(combinedBuffer);
        // Return as Buffer to maintain compatibility with existing tests
        return new Uint8Array(hashResult);
    }
    engineReset() {
        this.hashBuffer = [];
    }
    engineGetDigestLength() {
        return 32; // SHA-256 produces 32-byte digests
    }
    clone() {
        const copy = new SHA256Digest();
        copy.state = this.state;
        copy.provider = this.provider;
        // Deep copy the hashBuffer
        copy.hashBuffer = this.hashBuffer.map(buffer => new Uint8Array(buffer));
        return copy;
    }
    static getInstance(algorithm) {
        if (algorithm.toUpperCase() === "SHA-256" || algorithm.toUpperCase() === "SHA256") {
            return new SHA256Digest();
        }
        throw new Error(`Unsupported algorithm: ${algorithm}`);
    }
    static from(algorithm) {
        return SHA256Digest.getInstance(algorithm);
    }
}
