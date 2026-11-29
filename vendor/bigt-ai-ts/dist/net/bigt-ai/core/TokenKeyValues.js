import { KeyValue } from './KeyValue.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import { DataInputStream } from '../utils/DataInputStream.js';
export class TokenKeyValues {
    constructor() {
        this.keyvalues = null;
    }
    addKeyvalue(kv) {
        if (this.keyvalues === null) {
            this.keyvalues = [];
        }
        this.keyvalues.push(kv);
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        const list = this.keyvalues;
        if (list === null) {
            dos.writeInt(0);
        }
        else {
            dos.writeInt(list.length);
            for (const kv of list) {
                const bytes = kv.toByteArray();
                dos.writeInt(bytes.length);
                dos.writeBytes(new Uint8Array(bytes), 0, bytes.length);
            }
        }
        dos.close();
        return dos.toByteArray();
    }
    static parse(buf) {
        const tkv = new TokenKeyValues();
        if (buf === null || buf === undefined || buf.length === 0)
            return tkv;
        const dis = new DataInputStream(new Uint8Array(buf));
        const size = dis.readInt();
        for (let i = 0; i < size; i++) {
            const len = dis.readInt();
            const bytes = dis.readBytes(len);
            tkv.addKeyvalue(new KeyValue().parse(bytes));
        }
        dis.close();
        return tkv;
    }
    getKeyvalues() {
        return this.keyvalues;
    }
}
