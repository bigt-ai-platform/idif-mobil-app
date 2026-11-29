import { ECPoint } from '../core/ECPoint.js';
/**
 * A wrapper around ECPoint that delays decoding of the point for as long as possible. This is useful because point
 * encode/decode in Bouncy Castle is quite slow especially on Dalvik, as it often involves decompression/recompression.
 */
export class LazyECPoint {
    constructor(arg1, arg2) {
        this.point = null;
        if (arg1 instanceof ECPoint) {
            this.point = arg1;
            this.curve = null;
            this.bits = null;
        }
        else {
            this.curve = arg1;
            this.bits = arg2;
        }
    }
    get() {
        if (this.point === null) {
            if (this.curve === null || this.bits === null) {
                throw new Error("LazyECPoint not initialized with curve and bits");
            }
            this.point = ECPoint.decodePoint(this.bits);
        }
        return this.point;
    }
    // Delegated methods.
    getDetachedPoint() {
        return this.get().getDetachedPoint();
    }
    isInfinity() {
        return this.get().isInfinity();
    }
    timesPow2(e) {
        // Ensure exponentiation uses BigInteger for compatibility with ECPoint.multiply
        const exp = BigInt(2) ** BigInt(e);
        // Convert bigint to string then back to BigInt-compatible format if ECPoint.multiply expects it
        return this.get().multiply(exp);
    }
    // Assuming ECFieldElement and related methods are handled within ECPoint or a separate utility
    // public getYCoord(): any { return this.get().getYCoord(); }
    // public getZCoords(): any[] { return this.get().getZCoords(); }
    isNormalized() {
        return this.get().isNormalized();
    }
    isCompressed() {
        if (this.bits !== null) {
            return this.bits[0] === 2 || this.bits[0] === 3;
        }
        else {
            return this.get().isCompressed();
        }
    }
    multiply(k) {
        // Pass the bigint directly if ECPoint.multiply accepts it
        return this.get().multiply(k);
    }
    subtract(b) {
        return this.get().add(b.negate());
    }
    isValid() {
        return this.get().isValid();
    }
    // public scaleY(scale: any): ECPoint { return this.get().scaleY(scale); }
    // public getXCoord(): any { return this.get().getXCoord(); }
    // public scaleX(scale: any): ECPoint { return this.get().scaleX(scale); }
    equals(other) {
        return this.get().equals(other);
    }
    negate() {
        return this.get().negate();
    }
    threeTimes() {
        return this.get().threeTimes();
    }
    // public getZCoord(index: number): any { return this.get().getZCoord(index); }
    getEncoded(compressed) {
        if (compressed === this.isCompressed() && this.bits !== null) {
            return new Uint8Array(this.bits);
        }
        else {
            return this.get().encode(compressed);
        }
    }
    add(b) {
        return this.get().add(b);
    }
    twicePlus(b) {
        return this.get().twicePlus(b);
    }
    getCurve() {
        // Return a mock curve object
        return { curve: "secp256k1" };
    }
    normalize() {
        return this.get().normalize();
    }
    // public getY(): any { return this.normalize().getYCoord(); }
    twice() {
        return this.get().twice();
    }
    // public getAffineYCoord(): any { return this.get().getAffineYCoord(); }
    // public getAffineXCoord(): any { return this.get().getAffineXCoord(); }
    // public getX(): any { return this.normalize().getXCoord(); }
    equalsOther(o) {
        if (this === o)
            return true;
        if (o == null || !(o instanceof LazyECPoint))
            return false;
        const a = this.getCanonicalEncoding();
        const b = o.getCanonicalEncoding();
        return LazyECPoint.bytesEqual(a, b);
    }
    hashCode() {
        let hash = 0;
        const encoding = this.getCanonicalEncoding();
        for (const byte of encoding) {
            hash = (hash << 5) - hash + byte;
            hash |= 0; // Convert to 32bit integer
        }
        return hash;
    }
    getCanonicalEncoding() {
        return this.getEncoded(true);
    }
    // Helper: compare two Uint8Arrays
    static bytesEqual(a, b) {
        if (a.length !== b.length)
            return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i])
                return false;
        }
        return true;
    }
}
