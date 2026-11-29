var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class MultiSignBy {
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getTokenindex() {
        return this.tokenindex;
    }
    setTokenindex(tokenindex) {
        this.tokenindex = tokenindex;
    }
    getAddress() {
        return this.address;
    }
    setAddress(address) {
        this.address = address;
    }
    constructor() {
        this.tokenid = null;
        this.tokenindex = 0;
        this.address = null;
        this.publickey = null;
        this.signature = null;
    }
    getPublickey() {
        return this.publickey;
    }
    setPublickey(publickey) {
        this.publickey = publickey;
    }
    getSignature() {
        return this.signature;
    }
    setSignature(signature) {
        this.signature = signature;
    }
    toString() {
        return `MultiSignBy [tokenid=${this.tokenid}, tokenindex=${this.tokenindex}, address=${this.address}` +
            `, publickey=${this.publickey}, signature=${this.signature}]`;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSignBy.prototype, "tokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], MultiSignBy.prototype, "tokenindex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSignBy.prototype, "address", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSignBy.prototype, "publickey", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSignBy.prototype, "signature", void 0);
