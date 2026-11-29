import { KeyValue } from "./KeyValue.js";
import { Utils } from "./Utils.js";
import { UnsafeByteArrayOutputStream } from "./UnsafeByteArrayOutputStream.js";
import { DataInputStream } from "../utils/DataInputStream.js";
/*
 * help to set memo string as key value list
 */
export class MemoInfo {
    constructor(memo) {
        this.kv = null;
        if (memo) {
            this.kv = [];
            const keyValue = new KeyValue();
            keyValue.setKey(MemoInfo.MEMO);
            keyValue.setValue(memo);
            this.kv.push(keyValue);
        }
    }
    /*
     * add ENCRYPT data as key value
     */
    addEncryptMemo(memo) {
        if (this.kv === null) {
            this.kv = [];
        }
        const keyValue = new KeyValue();
        keyValue.setKey(MemoInfo.ENCRYPT);
        keyValue.setValue(memo);
        this.kv.push(keyValue);
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        const list = this.kv;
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
    static parseBytes(buf) {
        if (buf === null || buf === undefined || buf.length === 0)
            return null;
        const m = new MemoInfo();
        const dis = new DataInputStream(new Uint8Array(buf));
        const size = dis.readInt();
        m.kv = [];
        for (let i = 0; i < size; i++) {
            const len = dis.readInt();
            const bytes = dis.readBytes(len);
            m.kv.push(new KeyValue().parse(bytes));
        }
        dis.close();
        return m;
    }
    /** Parse from a String - tries hex-encoded binary first, then legacy JSON. */
    static parse(str) {
        if (str === null)
            return null;
        if (str instanceof Uint8Array)
            return MemoInfo.parseBytes(str);
        // Try hex-encoded binary first
        try {
            const buf = Utils.HEX.decode(str);
            return MemoInfo.parseBytes(buf);
        }
        catch (e) {
            // Fallback to legacy JSON
            return MemoInfo.fromJson(str);
        }
    }
    toJson() {
        return JSON.stringify(this);
    }
    static fromJson(jsonStr) {
        if (jsonStr === null)
            return null;
        try {
            const parsed = JSON.parse(jsonStr);
            const m = new MemoInfo();
            if (parsed.kv !== undefined && parsed.kv !== null) {
                m.kv = parsed.kv.map((item) => {
                    const kv = new KeyValue();
                    kv.setKey(item.key !== undefined ? item.key : null);
                    kv.setValue(item.value !== undefined ? item.value : null);
                    return kv;
                });
            }
            return m;
        }
        catch (e) {
            throw new Error(e);
        }
    }
    /*
     * used for display the memo and cutoff maximal to 20 chars
     */
    static parseToString(str) {
        try {
            if (str === null)
                return null;
            const buf = Utils.HEX.decode(str);
            const m = MemoInfo.parseBytes(buf);
            if (m === null)
                return null;
            let s = "";
            if (m.getKv()) {
                for (const keyvalue of m.getKv()) {
                    if (MemoInfo.valueDisplay(keyvalue) !== null &&
                        keyvalue.getKey() !== null &&
                        keyvalue.getKey() !== "null" &&
                        keyvalue.getKey().length > 0) {
                        s += `${keyvalue.getKey()}: ${MemoInfo.valueDisplay(keyvalue)} \n`;
                    }
                }
            }
            return s;
        }
        catch (e) {
            // Fallback: try parsing as legacy JSON
            try {
                return MemoInfo.parseToStringJson(str);
            }
            catch (e2) {
                return str;
            }
        }
    }
    static parseToStringJson(jsonStr) {
        if (jsonStr === null)
            return null;
        try {
            const m = MemoInfo.fromJson(jsonStr);
            let s = "";
            if (m && m.getKv()) {
                for (const keyvalue of m.getKv()) {
                    if (MemoInfo.valueDisplay(keyvalue) !== null &&
                        keyvalue.getKey() !== null &&
                        keyvalue.getKey() !== "null" &&
                        keyvalue.getKey().length > 0) {
                        s += `${keyvalue.getKey()}: ${MemoInfo.valueDisplay(keyvalue)} \n`;
                    }
                }
            }
            return s;
        }
        catch (e) {
            return jsonStr;
        }
    }
    static valueDisplay(keyvalue) {
        if (keyvalue.getValue() === null) {
            return "";
        }
        if (keyvalue.getValue().length < 40) {
            return keyvalue.getValue();
        }
        else {
            return keyvalue.getValue().substring(0, 40) + "...";
        }
    }
    getKv() {
        return this.kv;
    }
    setKv(kv) {
        this.kv = kv;
    }
}
MemoInfo.MEMO = "memo";
MemoInfo.ENCRYPT = "SignedData";
