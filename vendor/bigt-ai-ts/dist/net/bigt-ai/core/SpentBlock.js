var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DataClass } from "./DataClass.js";
import { Sha256Hash } from "./Sha256Hash.js";
import { Utils } from "../utils/Utils.js";
import { DataInputStream } from "../utils/DataInputStream.js";
import { UnsafeByteArrayOutputStream } from "./UnsafeByteArrayOutputStream.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class SpentBlock extends DataClass {
    constructor() {
        super(...arguments);
        this.blockHash = null;
        this.confirmed = false;
        this.spent = false;
        this.spenderBlockHash = null;
        this.time = 0;
    }
    setDefault() {
        this.spent = false;
        this.confirmed = false;
        this.spenderBlockHash = null;
        this.time = Math.floor(Date.now() / 1000);
    }
    getBlockHashHex() {
        return this.blockHash !== null
            ? Utils.HEX.encode(this.blockHash.getBytes())
            : "";
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        const superBytes = new Uint8Array(super.toByteArray());
        baos.writeBytes(superBytes, 0, superBytes.length);
        const blockHashBytes = this.blockHash === null
            ? Sha256Hash.ZERO_HASH.getBytes()
            : this.blockHash.getBytes();
        Utils.writeNBytes(baos, new Uint8Array(blockHashBytes));
        baos.writeBoolean(this.confirmed);
        baos.writeBoolean(this.spent);
        const spenderBlockHashBytes = this.spenderBlockHash === null
            ? Sha256Hash.ZERO_HASH.getBytes()
            : this.spenderBlockHash.getBytes();
        Utils.writeNBytes(baos, new Uint8Array(spenderBlockHashBytes));
        baos.writeLong(this.time);
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        const blockHashBytes = Utils.readNBytes(dis);
        if (blockHashBytes) {
            this.blockHash = Sha256Hash.wrap(blockHashBytes);
        }
        if (this.blockHash?.equals(Sha256Hash.ZERO_HASH)) {
            this.blockHash = null;
        }
        this.confirmed = dis.readBoolean();
        this.spent = dis.readBoolean();
        const spenderBlockHashBytes = Utils.readNBytes(dis);
        if (spenderBlockHashBytes) {
            this.spenderBlockHash = Sha256Hash.wrap(spenderBlockHashBytes);
        }
        if (this.spenderBlockHash?.equals(Sha256Hash.ZERO_HASH)) {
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
    getBlockHash() {
        return this.blockHash;
    }
    setBlockHash(blockHash) {
        this.blockHash = blockHash;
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
        result = 31 * result + (this.blockHash ? this.blockHash.hashCode() : 0);
        result = 31 * result + (this.confirmed ? 1 : 0);
        result = 31 * result + (this.spent ? 1 : 0);
        result =
            31 * result +
                (this.spenderBlockHash ? this.spenderBlockHash.hashCode() : 0);
        result = 31 * result + this.time;
        return result;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (obj == null || this.constructor !== obj.constructor)
            return false;
        const other = obj;
        return ((this.blockHash === other.blockHash ||
            (this.blockHash !== null &&
                other.blockHash !== null &&
                this.blockHash.equals(other.blockHash))) &&
            this.confirmed === other.confirmed &&
            (this.spenderBlockHash === other.spenderBlockHash ||
                (this.spenderBlockHash !== null &&
                    other.spenderBlockHash !== null &&
                    this.spenderBlockHash.equals(other.spenderBlockHash))) &&
            this.spent === other.spent &&
            this.time === other.time);
    }
    toString() {
        return (` [blockHash=${this.blockHash}, confirmed=${this.confirmed}, spent=${this.spent}` +
            `, spenderBlockHash=${this.spenderBlockHash}, time=${this.time}]`);
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], SpentBlock.prototype, "blockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], SpentBlock.prototype, "confirmed", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], SpentBlock.prototype, "spent", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], SpentBlock.prototype, "spenderBlockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], SpentBlock.prototype, "time", void 0);
