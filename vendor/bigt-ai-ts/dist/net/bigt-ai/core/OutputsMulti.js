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
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class OutputsMulti {
    constructor(hash, toAddress, outputIndex) {
        this.hash = null;
        this.toAddress = null;
        this.outputIndex = 0;
        if (hash)
            this.hash = hash;
        if (toAddress)
            this.toAddress = toAddress;
        if (outputIndex !== undefined)
            this.outputIndex = outputIndex;
    }
    getHash() {
        return this.hash;
    }
    setHash(hash) {
        this.hash = hash;
    }
    getToAddress() {
        return this.toAddress;
    }
    setToAddress(toAddress) {
        this.toAddress = toAddress;
    }
    getOutputIndex() {
        return this.outputIndex;
    }
    setOutputIndex(outputIndex) {
        this.outputIndex = outputIndex;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], OutputsMulti.prototype, "hash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OutputsMulti.prototype, "toAddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OutputsMulti.prototype, "outputIndex", void 0);
