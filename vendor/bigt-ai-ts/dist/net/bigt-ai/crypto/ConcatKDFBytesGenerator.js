/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { sha256 } from '@noble/hashes/sha256';
import { sha512 } from '@noble/hashes/sha512';
// A simple SHA256 Digest implementation using @noble/hashes
export class SHA256Digest {
    constructor() {
        this.hash = sha256.create();
        this._digestSize = 32; // SHA256 produces a 32-byte hash
    }
    update(data) {
        this.hash.update(data);
    }
    digest() {
        const result = this.hash.digest();
        this.reset(); // Reset the hash after finalization
        return result;
    }
    reset() {
        this.hash = sha256.create();
    }
    getDigestSize() {
        return this._digestSize;
    }
}
// A simple SHA512 Digest implementation using @noble/hashes
export class SHA512Digest {
    constructor() {
        this.hash = sha512.create();
        this._digestSize = 64; // SHA512 produces a 64-byte hash
    }
    update(data) {
        this.hash.update(data);
    }
    digest() {
        const result = this.hash.digest();
        this.reset(); // Reset the hash after finalization
        return result;
    }
    reset() {
        this.hash = sha512.create();
    }
    getDigestSize() {
        return this._digestSize;
    }
}
export class KDFParameters {
    constructor(sharedSecret, iv) {
        this.sharedSecret = sharedSecret;
        this.iv = iv;
    }
    getSharedSecret() {
        return this.sharedSecret;
    }
    getIV() {
        return this.iv;
    }
}
export class ISO18033KDFParameters {
    constructor(seed) {
        this.seed = seed;
    }
    getSeed() {
        return this.seed;
    }
}
export class ConcatKDFBytesGenerator {
    constructor(counterStart, digest) {
        this.shared = null;
        this.iv = null;
        this.counterStart = counterStart;
        this.digest = digest;
    }
    static create(digest) {
        return new ConcatKDFBytesGenerator(1, digest);
    }
    init(param) {
        if (param instanceof KDFParameters) {
            const p = param;
            this.shared = p.getSharedSecret();
            this.iv = p.getIV();
        }
        else if (param instanceof ISO18033KDFParameters) {
            const p = param;
            this.shared = p.getSeed();
            this.iv = null;
        }
        else {
            throw new Error("KDF parameters required for ConcatKDFBytesGenerator");
        }
    }
    getDigest() {
        return this.digest;
    }
    generateBytes(out, outOff, len) {
        if (this.shared === null) {
            throw new Error("Shared secret not initialized. Call init() first with valid parameters.");
        }
        if ((out.length - len) < outOff) {
            throw new Error("output buffer too small");
        }
        const oBytes = len;
        const outLen = this.digest.getDigestSize();
        if (oBytes > ((2 << 32) - 1)) { // This check might need adjustment for JS number limits
            throw new Error("Output length too large");
        }
        const cThreshold = Math.ceil(oBytes / outLen);
        const dig = new Uint8Array(this.digest.getDigestSize());
        const C = new Uint8Array(4);
        // Helper to convert int to big-endian byte array
        const intToBigEndian = (num, arr, off) => {
            arr[off] = (num >>> 24) & 0xFF;
            arr[off + 1] = (num >>> 16) & 0xFF;
            arr[off + 2] = (num >>> 8) & 0xFF;
            arr[off + 3] = num & 0xFF;
        };
        intToBigEndian(this.counterStart, C, 0);
        let counterBase = this.counterStart & ~0xFF;
        for (let i = 0; i < cThreshold; i++) {
            this.digest.update(C);
            this.digest.update(this.shared);
            if (this.iv !== null) {
                this.digest.update(this.iv);
            }
            const currentDig = this.digest.digest(); // Changed from doFinal()
            dig.set(currentDig);
            if (len > outLen) {
                out.set(dig.slice(0, outLen), outOff);
                outOff += outLen;
                len -= outLen;
            }
            else {
                out.set(dig.slice(0, len), outOff);
            }
            // Increment C[3] and handle overflow
            C[3]++;
            if (C[3] === 0) { // Overflow
                counterBase += 0x100;
                intToBigEndian(counterBase, C, 0);
            }
        }
        this.digest.reset();
        return oBytes;
    }
}
