;
import { Utils } from './Utils.js';
import { Sha256Hash } from './Sha256Hash.js';
import { AddressFormatException } from '../exception/AddressFormatException.js';
import { WrongNetworkException } from '../exception/WrongNetworkException.js';
import { Script } from '../script/Script.js';
export class Address {
    static fromKey(params, key) {
        return Address.fromP2PKH(params, new Uint8Array(key.getPubKeyHash()));
    }
    constructor(params, version, hash160) {
        this.params = params;
        this.version = version;
        this.hash160 = hash160;
    }
    static fromP2SHHash(params, hash160) {
        return new Address(params, params.getP2SHHeader(), hash160);
    }
    static fromP2PKH(params, hash160) {
        return new Address(params, params.getAddressHeader(), hash160);
    }
    getVersion() {
        return this.version;
    }
    getHash160() {
        return this.hash160;
    }
    isP2SHAddress() {
        return this.version === this.params.getP2SHHeader();
    }
    static fromBase58(params, base58) {
        let bytes;
        try {
            bytes = Utils.base58ToBytes(base58);
        }
        catch (e) {
            throw new AddressFormatException(e instanceof Error ? e.message : String(e));
        }
        if (bytes.length < 5) {
            throw new AddressFormatException('Address is too short');
        }
        const version = bytes[0] & 0xFF;
        const hash160 = bytes.slice(1, bytes.length - 4);
        if (!Address.isAcceptableVersion(params, version)) {
            throw new WrongNetworkException(version, params.getAcceptableAddressCodes());
        }
        const checksum = Sha256Hash.hashTwice(new Uint8Array(bytes.slice(0, bytes.length - 4))).subarray(0, 4);
        if (!Utils.arraysEqual(new Uint8Array(bytes.slice(bytes.length - 4)), checksum)) {
            throw new AddressFormatException('Checksum does not validate');
        }
        return new Address(params, version, new Uint8Array(hash160));
    }
    toBase58() {
        const bytes = new Uint8Array(21);
        bytes[0] = this.version;
        bytes.set(this.hash160.subarray(0, 20), 1);
        const checksum = Sha256Hash.hashTwice(bytes).slice(0, 4);
        const combined = new Uint8Array(bytes.length + checksum.length);
        combined.set(bytes);
        combined.set(checksum, bytes.length);
        return Utils.bytesToBase58(combined);
    }
    static isAcceptableVersion(params, version) {
        return params.getAcceptableAddressCodes().includes(version);
    }
    toString() {
        return this.toBase58();
    }
    equals(other) {
        return this.params === other.params &&
            this.version === other.version &&
            Utils.arraysEqual(this.hash160, other.hash160);
    }
    compareTo(other) {
        const thisBytes = this.getHash160();
        const otherBytes = other.getHash160();
        for (let i = 0; i < Math.min(thisBytes.length, otherBytes.length); i++) {
            if (thisBytes[i] !== otherBytes[i]) {
                return thisBytes[i] - otherBytes[i];
            }
        }
        return thisBytes.length - otherBytes.length;
    }
    static fromP2PKHScript(params, script) {
        try {
            const scriptObj = new Script(script);
            if (scriptObj.isSentToAddress()) {
                const pubKeyHash = scriptObj.getPubKeyHash();
                return Address.fromP2PKH(params, new Uint8Array(pubKeyHash));
            }
            return null;
        }
        catch (e) {
            return null;
        }
    }
}
