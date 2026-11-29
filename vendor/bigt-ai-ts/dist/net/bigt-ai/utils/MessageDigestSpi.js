// MessageDigestSpi.ts
// Translation of java.security.MessageDigestSpi
export class MessageDigestSpi {
    engineGetDigestLength() {
        return 0;
    }
    engineUpdateBuffer(input) {
        if (input.length === 0)
            return;
        // If we can access the array directly
        this.engineUpdateBytes(input, 0, input.length);
    }
    engineDigestInto(buf, offset, len) {
        const digest = this.engineDigest();
        if (len < digest.length) {
            throw new Error("DigestException: partial digests not returned");
        }
        if (buf.length - offset < digest.length) {
            throw new Error("DigestException: insufficient space in the output buffer to store the digest");
        }
        buf.set(digest, offset);
        return digest.length;
    }
    clone() {
        // Shallow clone via Object.create
        const copy = Object.create(Object.getPrototypeOf(this));
        Object.assign(copy, this);
        if (this.tempArray) {
            copy.tempArray = new Uint8Array(this.tempArray);
        }
        return copy;
    }
}
