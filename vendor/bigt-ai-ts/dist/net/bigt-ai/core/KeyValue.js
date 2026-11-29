var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class KeyValue {
    constructor(key = '', value = '') {
        this.key = key;
        this.value = value;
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
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            dos.writeNBytesString(this.key);
            dos.writeNBytesString(this.value);
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    parseDIS(dis) {
        this.key = dis.readNBytesString() ?? '';
        this.value = dis.readNBytesString() ?? '';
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
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], KeyValue.prototype, "key", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], KeyValue.prototype, "value", void 0);
