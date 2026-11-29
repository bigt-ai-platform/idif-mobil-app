// MessageDigest.ts
// Translation of java.security.MessageDigest
import { MessageDigestSpi } from "./MessageDigestSpi.js";
export class MessageDigest extends MessageDigestSpi {
    constructor(algorithm, provider) {
        super();
        this.state = 0; // 0 = INITIAL, 1 = IN_PROGRESS
        this.algorithm = algorithm;
        this.provider = provider;
    }
    // -----------------------
    // Update methods
    // -----------------------
    updateByte(input) {
        this.engineUpdateByte(input);
        this.state = 1;
    }
    update(input, offset = 0, len) {
        if (!input) {
            throw new Error("No input buffer given");
        }
        const length = len ?? input.length - offset;
        if (input.length - offset < length) {
            throw new Error("Input buffer too short");
        }
        this.engineUpdateBytes(input, offset, length);
        this.state = 1;
    }
    updateBuffer(input) {
        if (!input) {
            throw new Error("Null input buffer");
        }
        this.engineUpdateBuffer(input);
        this.state = 1;
    }
    // -----------------------
    // Digest methods
    // -----------------------
    digest() {
        const result = this.engineDigest();
        this.state = 0;
        return result;
    }
    digestInto(buf, offset, len) {
        if (!buf) {
            throw new Error("No output buffer given");
        }
        if (buf.length - offset < len) {
            throw new Error("Output buffer too small for specified offset and length");
        }
        const numBytes = this.engineDigestInto(buf, offset, len);
        this.state = 0;
        return numBytes;
    }
    digestBytes(input) {
        this.update(input);
        return this.digest();
    }
    // -----------------------
    // Utility methods
    // -----------------------
    reset() {
        this.engineReset();
        this.state = 0;
    }
    getAlgorithm() {
        return this.algorithm;
    }
    getDigestLength() {
        const digestLen = this.engineGetDigestLength();
        if (digestLen === 0) {
            try {
                const md = this.clone();
                const digest = md.digest();
                return digest.length;
            }
            catch {
                return digestLen;
            }
        }
        return digestLen;
    }
    clone() {
        const copy = super.clone();
        copy.algorithm = this.algorithm;
        copy.state = this.state;
        copy.provider = this.provider;
        return copy;
    }
    toString() {
        let stateStr = "";
        switch (this.state) {
            case 0:
                stateStr = "<initialized>";
                break;
            case 1:
                stateStr = "<in progress>";
                break;
        }
        return `${this.algorithm} Message Digest from ${this.provider?.name ?? "(no provider)"}, ${stateStr}`;
    }
    // -----------------------
    // Constant-time comparison
    // -----------------------
    static isEqual(digesta, digestb) {
        if (digesta === digestb)
            return true;
        if (!digesta || !digestb)
            return false;
        const lenA = digesta.length;
        const lenB = digestb.length;
        if (lenB === 0) {
            return lenA === 0;
        }
        let result = lenA - lenB;
        for (let i = 0; i < lenA; i++) {
            // indexB = 0 if i >= lenB
            const indexB = i < lenB ? i : 0;
            result |= digesta[i] ^ digestb[indexB];
        }
        return result === 0;
    }
    /**
     * Returns a MessageDigest object that implements the specified digest algorithm.
     *
     * @param algorithm the name of the algorithm requested
     * @return a MessageDigest object that implements the specified algorithm
     * @throws Error if no implementation for the specified algorithm is available
     */
    static getInstance(algorithm) {
        // Simple factory method to create MessageDigest instances
        // For now, we'll throw an error and let the concrete implementations handle this
        throw new Error(`Unsupported algorithm: ${algorithm}. Use concrete implementation directly.`);
    }
    /**
     * Creates a MessageDigest instance for the specified algorithm.
     * This is a TypeScript translation of the Java MessageDigest.from() method.
     *
     * @param algorithm the name of the algorithm requested
     * @return a MessageDigest object that implements the specified algorithm
     * @throws Error if no implementation for the specified algorithm is available
     */
    static from(algorithm) {
        // In a real implementation, this would use a more sophisticated provider mechanism
        // For now, we'll delegate to getInstance
        return MessageDigest.getInstance(algorithm);
    }
}
