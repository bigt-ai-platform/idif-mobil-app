import scrypt_jsDefault from 'scrypt-js';
const { scrypt } = scrypt_jsDefault;
;
import { EncryptionType } from './EncryptableItem.js';
import { EncryptedData } from './EncryptedData.js';
// Import Node.js crypto module for random number generation
import * as nodeCrypto from 'crypto';
export class KeyCrypterScrypt {
    // Add the required method from KeyCrypter interface
    getUnderstoodEncryptionType() {
        return EncryptionType.ENCRYPTED_SCRYPT_AES;
    }
    constructor(params) {
        const salt = params?.salt ?? KeyCrypterScrypt.randomSalt();
        this.scryptParameters = {
            N: params?.N ?? 16384,
            r: params?.r ?? 8,
            p: params?.p ?? 1,
            salt,
        };
    }
    static randomSalt() {
        const array = new Uint8Array(KeyCrypterScrypt.SALT_LENGTH);
        // Check if we're in a browser environment with crypto available
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
            crypto.getRandomValues(array);
        }
        else {
            // Use Node.js crypto module (imported at the top)
            nodeCrypto.randomFillSync(array);
        }
        return array;
    }
    async deriveKey(password) {
        const passwordBytes = new TextEncoder().encode(password);
        return this.deriveKeyFromBytes(passwordBytes);
    }
    /**
     * Derives the AES key exactly like the legacy Java `KeyCrypterScrypt`: the
     * password is first converted with {@link convertToByteArray} (UTF-16BE, two
     * bytes per char), NOT UTF-8. Password-protected old-format `.wallet`
     * protobuf files written by the legacy Java clients can only be decrypted
     * with this derivation, so the `.wallet` import path must use it instead of
     * {@link deriveKey}.
     */
    async deriveKeyJava(password) {
        return this.deriveKeyFromBytes(KeyCrypterScrypt.convertToByteArray(password));
    }
    async deriveKeyFromBytes(passwordBytes) {
        const { N, r, p, salt } = this.scryptParameters;
        const key = await scrypt(passwordBytes, salt, N, r, p, KeyCrypterScrypt.KEY_LENGTH);
        return { key: new Uint8Array(key) };
    }
    async encrypt(plainBytes, aesKey) {
        const keyBytes = aesKey.key;
        const iv = new Uint8Array(KeyCrypterScrypt.BLOCK_LENGTH);
        // Generate random IV using the same approach as randomSalt
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
            crypto.getRandomValues(iv);
        }
        else {
            // Use Node.js crypto module (imported at the top)
            nodeCrypto.randomFillSync(iv);
        }
        // Use Web Crypto API for AES-CBC encryption when available
        if (typeof crypto !== 'undefined' && crypto.subtle) {
            try {
                const keyBuf = keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength);
                const ivBuf = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength);
                const plainBuf = plainBytes.buffer.slice(plainBytes.byteOffset, plainBytes.byteOffset + plainBytes.byteLength);
                // Import the key for Web Crypto API
                const importedKey = await crypto.subtle.importKey('raw', keyBuf, { name: 'AES-CBC' }, false, ['encrypt']);
                const encryptedBuffer = await crypto.subtle.encrypt({ name: 'AES-CBC', iv: ivBuf }, importedKey, plainBuf);
                return new EncryptedData(iv, new Uint8Array(encryptedBuffer));
            }
            catch (e) {
                // Fallback implementation - this is a simpler approach that may not be as secure
                // but maintains compatibility for environments without Web Crypto API
                throw new Error('bad decrypt');
            }
        }
        else {
            // Fallback to Node.js crypto for AES-CBC encryption
            try {
                const cipher = nodeCrypto.createCipheriv('aes-256-cbc', keyBytes, iv);
                let encrypted = cipher.update(new Uint8Array(plainBytes));
                const final = cipher.final();
                const encryptedBuffer = new Uint8Array(encrypted.length + final.length);
                encryptedBuffer.set(encrypted, 0);
                encryptedBuffer.set(final, encrypted.length);
                return new EncryptedData(iv, encryptedBuffer);
            }
            catch (e) {
                throw new Error('bad decrypt');
            }
        }
    }
    async decrypt(data, aesKey) {
        const { initialisationVector: iv, encryptedBytes } = data;
        const keyBytes = aesKey.key;
        if (typeof crypto !== 'undefined' && crypto.subtle) {
            try {
                const keyBuf = keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength);
                const ivBuf = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength);
                const encBuf = encryptedBytes.buffer.slice(encryptedBytes.byteOffset, encryptedBytes.byteOffset + encryptedBytes.byteLength);
                const importedKey = await crypto.subtle.importKey('raw', keyBuf, { name: 'AES-CBC' }, false, ['decrypt']);
                const decryptedBuffer = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: ivBuf }, importedKey, encBuf);
                return new Uint8Array(decryptedBuffer);
            }
            catch (e) {
                // Throw the expected error message for compatibility
                throw new Error('bad decrypt');
            }
        }
        else {
            // Fallback to Node.js crypto for AES-CBC decryption
            try {
                const decipher = nodeCrypto.createDecipheriv('aes-256-cbc', keyBytes, iv);
                let decrypted = decipher.update(new Uint8Array(encryptedBytes));
                const final = decipher.final();
                const decryptedBuffer = new Uint8Array(decrypted.length + final.length);
                decryptedBuffer.set(decrypted, 0);
                decryptedBuffer.set(final, decrypted.length);
                return decryptedBuffer;
            }
            catch (e) {
                throw new Error('bad decrypt');
            }
        }
    }
    getScryptParameters() {
        return this.scryptParameters;
    }
    static convertToByteArray(str) {
        // UTF-16 to byte array
        const buf = new Uint8Array(str.length * 2);
        for (let i = 0; i < str.length; i++) {
            const code = str.charCodeAt(i);
            buf[i * 2] = code >> 8;
            buf[i * 2 + 1] = code & 0xff;
        }
        return buf;
    }
    toString() {
        return `AES-256-CBC, Scrypt (N: ${this.scryptParameters.N})`;
    }
    equals(other) {
        if (other instanceof KeyCrypterScrypt) {
            // NOTE: compare bytes without Buffer — this runs in the browser (web
            // wallet import), where the Node Buffer global is not available.
            const a = this.scryptParameters.salt;
            const b = other.scryptParameters.salt;
            if (a.length !== b.length) {
                return false;
            }
            for (let i = 0; i < a.length; i++) {
                if (a[i] !== b[i]) {
                    return false;
                }
            }
            return (this.scryptParameters.N === other.scryptParameters.N &&
                this.scryptParameters.r === other.scryptParameters.r &&
                this.scryptParameters.p === other.scryptParameters.p);
        }
        return false;
    }
    hashCode() {
        // Simple hashCode using sum of bytes + scrypt params
        const saltSum = this.scryptParameters.salt.reduce((acc, v) => acc + v, 0);
        return saltSum + this.scryptParameters.N + this.scryptParameters.r + this.scryptParameters.p;
    }
}
KeyCrypterScrypt.KEY_LENGTH = 32;
KeyCrypterScrypt.BLOCK_LENGTH = 16;
KeyCrypterScrypt.SALT_LENGTH = 8;
