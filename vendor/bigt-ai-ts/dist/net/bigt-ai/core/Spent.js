var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DataClass } from './DataClass.js';
import { Sha256Hash } from './Sha256Hash.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class Spent extends DataClass {
    constructor() {
        super(...arguments);
        this.confirmed = false;
        this.spent = false;
        this.spenderBlockHash = null;
        this.time = 0;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            baos.writeBytes(superBytes, 0, superBytes.length);
            baos.writeBoolean(this.confirmed);
            baos.writeBoolean(this.spent);
            const bytes = this.spenderBlockHash === null ? Sha256Hash.ZERO_HASH.getBytes() : this.spenderBlockHash.getBytes();
            baos.writeBytes(bytes, 0, bytes.length);
            baos.writeLong(this.time);
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.confirmed = dis.readBoolean();
        this.spent = dis.readBoolean(); // This line appears twice in Java, replicating for now
        this.spenderBlockHash = Sha256Hash.wrap(dis.readBytes(32));
        if (this.spenderBlockHash !== null && this.spenderBlockHash.equals(Sha256Hash.ZERO_HASH)) {
            this.spenderBlockHash = null;
        }
        this.time = dis.readLong();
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
    isConfirmed() {
        return this.confirmed;
    }
    setConfirmed(confirmed) {
        this.confirmed = confirmed;
    }
    isSpent() {
        return this.spent;
    }
    setSpent(spent) {
        this.spent = spent;
    }
    getSpenderBlockHash() {
        return this.spenderBlockHash;
    }
    setSpenderBlockHash(spenderBlockHash) {
        this.spenderBlockHash = spenderBlockHash;
    }
    getTime() {
        return this.time;
    }
    setTime(time) {
        this.time = time;
    }
    hashCode() {
        let result = 17;
        result = 31 * result + (this.confirmed ? 1 : 0);
        result = 31 * result + (this.spent ? 1 : 0);
        result = 31 * result + (this.spenderBlockHash ? Spent.hashBytesToInt(this.spenderBlockHash.getBytes()) : 0);
        result = 31 * result + this.time;
        return result;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (obj == null || this.constructor !== obj.constructor)
            return false;
        const other = obj;
        return this.confirmed === other.confirmed &&
            (this.spenderBlockHash === other.spenderBlockHash || (this.spenderBlockHash !== null && other.spenderBlockHash !== null && this.spenderBlockHash.equals(other.spenderBlockHash))) &&
            this.spent === other.spent &&
            this.time === other.time;
    }
    toString() {
        return `Spent [confirmed=${this.confirmed}, spent=${this.spent}` +
            `, spenderBlockHash=${this.spenderBlockHash}, time=${this.time}]`;
    }
    // Utility method to hash bytes to int (simple implementation)
    static hashBytesToInt(bytes) {
        let hash = 0;
        for (let i = 0; i < bytes.length; i++) {
            hash = ((hash << 5) - hash) + bytes[i];
            hash |= 0; // Convert to 32bit integer
        }
        return hash;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], Spent.prototype, "confirmed", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], Spent.prototype, "spent", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], Spent.prototype, "spenderBlockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Spent.prototype, "time", void 0);
