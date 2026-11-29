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
export class PayMultiSignAddress {
    constructor() {
        this.orderid = null;
        this.pubKey = null;
        this.sign = 0;
        this.signInputData = null;
        this.signIndex = 0;
    }
    getSignIndex() {
        return this.signIndex;
    }
    setSignIndex(signIndex) {
        this.signIndex = signIndex;
    }
    getSignInputDataHex() {
        if (this.signInputData === null) {
            return "";
        }
        return Utils.HEX.encode(this.signInputData);
    }
    getSignInputData() {
        return this.signInputData;
    }
    setSignInputData(signInputData) {
        this.signInputData = signInputData;
    }
    getOrderid() {
        return this.orderid;
    }
    setOrderid(orderid) {
        this.orderid = orderid;
    }
    getPubKey() {
        return this.pubKey;
    }
    setPubKey(pubKey) {
        this.pubKey = pubKey;
    }
    getSign() {
        return this.sign;
    }
    setSign(sign) {
        this.sign = sign;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSignAddress.prototype, "orderid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSignAddress.prototype, "pubKey", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSignAddress.prototype, "sign", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], PayMultiSignAddress.prototype, "signInputData", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSignAddress.prototype, "signIndex", void 0);
