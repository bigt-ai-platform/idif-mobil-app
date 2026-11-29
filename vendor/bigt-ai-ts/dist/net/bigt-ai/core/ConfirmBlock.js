var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Sha256Hash } from './Sha256Hash.js';
import { DataClass } from './DataClass.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class ConfirmBlock extends DataClass {
    constructor() {
        super();
        this.blockHash = null;
        this.confirmed = false;
        this.time = 0;
        this.setDefault();
    }
    setDefault() {
        this.confirmed = false;
        this.time = Math.floor(Date.now() / 1000);
    }
    parseDIS(dis) {
        this.setVersion(dis.readLong());
        this.blockHash = Sha256Hash.wrap(dis.readBytes(32));
        this.confirmed = dis.readBoolean();
        this.time = dis.readLong();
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
    getTime() {
        return this.time;
    }
    setTime(time) {
        this.time = time;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], ConfirmBlock.prototype, "blockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], ConfirmBlock.prototype, "confirmed", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], ConfirmBlock.prototype, "time", void 0);
