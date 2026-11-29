var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Utils } from '../utils/Utils.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class MultiSign {
    constructor() {
        this.id = null;
        this.tokenid = null;
        this.tokenindex = 0;
        this.blockhashHex = null;
        this.address = null;
        this.sign = 0;
    }
    getBlockhashHex() {
        if (this.blockhashHex === null) {
            return "";
        }
        return this.blockhashHex;
    }
    setBlockhashHex(blockhashHex) {
        this.blockhashHex = blockhashHex;
    }
    getBlockbytes() {
        if (this.blockhashHex === null) {
            return null;
        }
        return Utils.HEX.decode(this.blockhashHex);
    }
    setBlockbytes(blockbytes) {
        if (blockbytes === null) {
            this.blockhashHex = null;
        }
        else {
            this.blockhashHex = Utils.HEX.encode(blockbytes);
        }
    }
    getSign() {
        return this.sign;
    }
    setSign(sign) {
        this.sign = sign;
    }
    getId() {
        return this.id;
    }
    setId(id) {
        this.id = id;
    }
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
    toString() {
        return `MultiSign [id=${this.id}, tokenid=${this.tokenid}, tokenindex=${this.tokenindex}, blockbytes=${this.blockhashHex ? this.blockhashHex : 'null'}, address=${this.address}, sign=${this.sign}]`;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSign.prototype, "id", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSign.prototype, "tokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], MultiSign.prototype, "tokenindex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSign.prototype, "blockhashHex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], MultiSign.prototype, "address", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], MultiSign.prototype, "sign", void 0);
