export class MGFParameters {
    constructor(seed) {
        this.seed = seed;
    }
}
/**
 * This class is borrowed from spongycastle project
 * The only change made is addition of 'counterStart' parameter to
 * conform to Crypto++ capabilities
 */
export class MGF1BytesGeneratorExt {
    constructor(digest, counterStart) {
        this.seed = null;
        this.digest = digest;
        this.hLen = digest.getDigestSize();
        this.counterStart = counterStart;
    }
    init(param) {
        if (!(param instanceof MGFParameters)) {
            throw new Error("MGF parameters required for MGF1Generator");
        }
        else {
            const p = param;
            this.seed = p.seed;
        }
    }
    getDigest() {
        return this.digest;
    }
    ItoOSP(i, sp) {
        sp[0] = (i >>> 24) & 0xFF;
        sp[1] = (i >>> 16) & 0xFF;
        sp[2] = (i >>> 8) & 0xFF;
        sp[3] = i & 0xFF;
    }
    generateBytes(out, outOff, len) {
        if (out.length - len < outOff) {
            throw new Error("output buffer too small");
        }
        if (this.seed === null) {
            throw new Error("MGF1BytesGeneratorExt not initialized with seed");
        }
        const hashBuf = new Uint8Array(this.hLen);
        const C = new Uint8Array(4);
        let counter = 0;
        let hashCounter = this.counterStart;
        this.digest.reset();
        if (len > this.hLen) {
            do {
                this.ItoOSP(hashCounter++, C);
                this.digest.update(this.seed);
                this.digest.update(C);
                const result = this.digest.digest();
                hashBuf.set(result);
                out.set(hashBuf, outOff + counter * this.hLen);
                counter++;
            } while (counter < Math.floor(len / this.hLen));
        }
        if (counter * this.hLen < len) {
            this.ItoOSP(hashCounter, C);
            this.digest.update(this.seed);
            this.digest.update(C);
            const result = this.digest.digest();
            hashBuf.set(result);
            out.set(hashBuf.slice(0, len - counter * this.hLen), outOff + counter * this.hLen);
        }
        return len;
    }
}
