import { Utils } from '../utils/Utils.js';
import { PQKey } from '../crypto/pq/PQKey.js';
export class PermissionDomainname {
    constructor(pubKeyHex, priKeyHex) {
        this.pubKeyHex = null;
        this.priKeyHex = null;
        if (pubKeyHex)
            this.pubKeyHex = pubKeyHex;
        if (priKeyHex)
            this.priKeyHex = priKeyHex;
    }
    getPubKeyHex() {
        return this.pubKeyHex;
    }
    setPubKeyHex(pubKeyHex) {
        this.pubKeyHex = pubKeyHex;
    }
    getPriKeyHex() {
        return this.priKeyHex;
    }
    setPriKeyHex(priKeyHex) {
        this.priKeyHex = priKeyHex;
    }
    getPriKeyBuf() {
        return this.priKeyHex ? Utils.HEX.decode(this.priKeyHex) : new Uint8Array();
    }
    getPubKeyBuf() {
        return this.pubKeyHex ? Utils.HEX.decode(this.pubKeyHex) : new Uint8Array();
    }
    getOutKey() {
        const pubKey = this.getPubKeyBuf();
        if (pubKey === null || pubKey.length === 0 || pubKey[0] !== 0x05) {
            return PQKey.createNew();
        }
        const outKey = PQKey.fromPublicOnly(pubKey);
        return outKey;
    }
}
