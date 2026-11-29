import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import * as aes from '@noble/ciphers/aes.js';
export class KeyParameter {
    constructor(key) {
        this.key = key;
    }
}
export class ParametersWithIV {
    constructor(parameters, iv) {
        this.parameters = parameters;
        this.iv = iv;
    }
}
export class IESParameters {
    constructor(derivationV, encodingV, macKeySize, cipherKeySize // Optional for stream ciphers
    ) {
        this.derivationV = derivationV;
        this.encodingV = encodingV;
        this.macKeySize = macKeySize;
        this.cipherKeySize = cipherKeySize;
    }
}
export class IESWithCipherParameters extends IESParameters {
}
// --- Implementations --- //
export class ECDHBasicAgreement {
    constructor() {
        this.curve = { curve: "secp256k1" };
        this.privateKey = null;
    }
    init(privKey) {
        if (privKey instanceof ECPrivateKeyParameters) {
            this.privateKey = privKey.d;
        }
        else {
            throw new Error("Invalid private key parameters");
        }
    }
    calculateAgreement(pubKey) {
        if (!this.privateKey) {
            throw new Error("Private key not initialized");
        }
        if (pubKey instanceof ECPublicKeyParameters) {
            // Shared secret calculation is not implemented with secp256k1 library
            // This requires more complex implementation with the native library
            throw new Error("ECDH shared secret not implemented with secp256k1 library");
        }
        else {
            throw new Error("Invalid public key parameters");
        }
    }
    getFieldSize() {
        // Return the bit length of the curve order n (secp256k1 has 256-bit field)
        return 256;
    }
}
export class HMacSHA256 {
    constructor() {
        this.key = null;
        this._macSize = 32; // SHA256 HMAC size
    }
    init(key) {
        if (key instanceof KeyParameter) {
            this.key = key.key;
        }
        else {
            throw new Error("Invalid key parameter for HMAC");
        }
    }
    update(input, inOff, len) {
        // No-op for one-shot HMAC
    }
    doFinal(out, outOff) {
        if (!this.key)
            throw new Error("HMAC key not initialized");
        // One-shot HMAC for the entire buffer
        const result = hmac(sha256, this.key, out.slice(outOff));
        out.set(result, outOff);
        this.reset();
        return result.length;
    }
    getMacSize() {
        return this._macSize;
    }
    reset() {
        this.key = null;
    }
}
export class AESEngine {
    constructor() {
        this._forEncryption = false;
        this._key = null;
        this._iv = null;
    }
    init(forEncryption, params) {
        this._forEncryption = forEncryption;
        if (params instanceof ParametersWithIV) {
            this._key = params.parameters.key;
            this._iv = params.iv;
        }
        else if (params instanceof KeyParameter) {
            this._key = params.key;
            this._iv = null; // No IV for this mode
        }
        else {
            throw new Error("Invalid parameters for AESEngine");
        }
    }
    processBytes(input, inOff, len, output, outOff) {
        if (!this._key)
            throw new Error("AESEngine not initialized: missing key");
        if (this._iv === null)
            throw new Error("AESEngine not initialized: missing IV");
        const data = input.slice(inOff, inOff + len);
        // Use aes.ctr for CTR mode
        const cipher = aes.ctr(this._key, this._iv);
        const result = this._forEncryption ? cipher.encrypt(data) : cipher.decrypt(data);
        output.set(result, outOff);
        return result.length;
    }
    doFinal(output, outOff) {
        // For CTR mode, doFinal typically doesn't do anything extra after processBytes
        return 0;
    }
    getOutputSize(len) {
        return len;
    }
    getUpdateOutputSize(len) {
        return len;
    }
    reset() {
        this._key = null;
        this._iv = null;
    }
}
export class ECPrivateKeyParameters {
    constructor(d, curve) {
        this.d = d;
        this.curve = curve;
    }
}
export class ECPublicKeyParameters {
    constructor(q, curve) {
        this.q = q;
        this.curve = curve;
    }
}
// --- IESEngine Class --- //
export class IESEngine {
    constructor(agree, kdf, mac, hash, cipher) {
        this.forEncryption = false;
        this.privParam = null;
        this.pubParam = null;
        this.param = null;
        this.V = new Uint8Array(0);
        this.keyPairGenerator = null;
        this.keyParser = null;
        this.IV = null;
        this.hashK2 = true;
        this.agree = agree;
        this.kdf = kdf;
        this.mac = mac;
        this.hash = hash;
        this.macBuf = new Uint8Array(mac.getMacSize());
        this.cipher = cipher;
    }
    setHashMacKey(hashK2) {
        this.hashK2 = hashK2;
    }
    init(...args) {
        if (args.length === 4) {
            const [forEncryption, privParam, pubParam, params] = args;
            this.forEncryption = forEncryption;
            this.privParam = privParam;
            this.pubParam = pubParam;
            this.V = new Uint8Array(0);
            this.extractParams(params);
        }
        else if (args.length === 3) {
            const [keyParam, params, thirdArg] = args;
            if (thirdArg && typeof thirdArg.generate === 'function') { // EphemeralKeyPairGenerator
                this.forEncryption = true;
                this.pubParam = keyParam;
                this.keyPairGenerator = thirdArg;
                this.extractParams(params);
            }
            else if (thirdArg && typeof thirdArg.readKey === 'function') { // KeyParser
                this.forEncryption = false;
                this.privParam = keyParam;
                this.keyParser = thirdArg;
                this.extractParams(params);
            }
            else {
                throw new Error("Invalid init parameters");
            }
        }
        else {
            throw new Error("Invalid number of arguments for init");
        }
    }
    extractParams(params) {
        if (params instanceof ParametersWithIV) {
            this.IV = params.iv;
            this.param = params.parameters;
        }
        else {
            this.IV = null;
            this.param = params;
        }
    }
    getCipher() {
        return this.cipher;
    }
    getMac() {
        return this.mac;
    }
    // Helper: BigInt to Uint8Array (length bytes)
    static bigIntegerToBytes(bi, length) {
        let hex = bi.toString(16);
        if (hex.length % 2 !== 0)
            hex = '0' + hex;
        const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
        if (bytes.length < length) {
            const newBytes = new Uint8Array(length);
            newBytes.set(bytes, length - bytes.length);
            return newBytes;
        }
        return bytes;
    }
    // Helper: compare two Uint8Array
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
