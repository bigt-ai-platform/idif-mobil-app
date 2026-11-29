/**
 * <p>An instance of EncryptedData is a holder for an initialization vector and encrypted bytes. It is typically
 * used to hold encrypted private key bytes.</p>
 *
 * <p>The initialisation vector is random data that is used to initialise the AES block cipher when the
 * private key bytes were encrypted. You need these for decryption.</p>
 */
export class EncryptedData {
    constructor(initialisationVector, encryptedBytes) {
        this.initialisationVector = new Uint8Array(initialisationVector);
        this.encryptedBytes = new Uint8Array(encryptedBytes);
    }
    equals(o) {
        if (this === o)
            return true;
        if (o == null || this.constructor !== o.constructor)
            return false;
        const other = o;
        return this.encryptedBytes.every((value, index) => value === other.encryptedBytes[index]) &&
            this.initialisationVector.every((value, index) => value === other.initialisationVector[index]);
    }
    hashCode() {
        let result = 1;
        for (const byte of this.encryptedBytes) {
            result = 31 * result + byte;
        }
        for (const byte of this.initialisationVector) {
            result = 31 * result + byte;
        }
        return result;
    }
    toString() {
        return `EncryptedData [initialisationVector=${this.initialisationVector}, encryptedPrivateKey=${this.encryptedBytes}]`;
    }
}
