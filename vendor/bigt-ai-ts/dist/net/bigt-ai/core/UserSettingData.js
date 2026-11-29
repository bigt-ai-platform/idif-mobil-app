import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class UserSettingData {
    constructor() {
        this.key = null;
        this.value = null;
        this.domain = null;
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            dos.writeNBytesString(this.key || "");
            dos.writeNBytesString(this.value || "");
            dos.writeNBytesString(this.domain || "");
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    parseDIS(dis) {
        this.key = dis.readNBytesString();
        this.value = dis.readNBytesString();
        this.domain = dis.readNBytesString();
        return this;
    }
    parse(buf) {
        const bain = new DataInputStream(new Uint8Array(buf));
        try {
            this.parseDIS(bain);
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    getKey() {
        return this.key;
    }
    setKey(key) {
        this.key = key;
    }
    getValue() {
        return this.value;
    }
    setValue(value) {
        this.value = value;
    }
    getDomain() {
        return this.domain;
    }
    setDomain(domain) {
        this.domain = domain;
    }
}
