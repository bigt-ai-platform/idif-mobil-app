import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class Contact {
    constructor() {
        this.name = "";
        this.address = "";
    }
    getName() {
        return this.name;
    }
    setName(name) {
        this.name = name;
    }
    getAddress() {
        return this.address;
    }
    setAddress(address) {
        this.address = address;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            baos.writeNBytesString(this.name);
            baos.writeNBytesString(this.address);
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        this.name = dis.readNBytesString() ?? "";
        this.address = dis.readNBytesString() ?? "";
        return this;
    }
    parse(buf) {
        const buffer = new Uint8Array(buf); // Convert Uint8Array to Buffer
        const bain = new DataInputStream(buffer);
        try {
            this.parseDIS(bain);
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
}
