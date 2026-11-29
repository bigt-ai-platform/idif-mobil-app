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
export class PayMultiSign {
    constructor() {
        this.orderid = null;
        this.tokenid = null;
        this.toaddress = null;
        this.blockhashHex = null;
        this.blockhash = null;
        this.amount = null;
        this.minsignnumber = 0;
        this.pubKeyHex = null;
        this.outputHashHex = null;
        this.outputindex = 0;
        this.sign = 0;
        this.signcount = 0;
    }
    getOutputHashHex() {
        return this.outputHashHex;
    }
    setOutputHashHex(outputHashHex) {
        this.outputHashHex = outputHashHex;
    }
    getPubKeyHex() {
        return this.pubKeyHex;
    }
    setPubKeyHex(pubKeyHex) {
        this.pubKeyHex = pubKeyHex;
    }
    getOrderid() {
        return this.orderid;
    }
    setOrderid(orderid) {
        this.orderid = orderid;
    }
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getToaddress() {
        return this.toaddress;
    }
    setToaddress(toaddress) {
        this.toaddress = toaddress;
    }
    getAmount() {
        return this.amount;
    }
    setAmount(amount) {
        this.amount = amount;
    }
    getMinsignnumber() {
        return this.minsignnumber;
    }
    setMinsignnumber(minsignnumber) {
        this.minsignnumber = minsignnumber;
    }
    getBlockhashHex() {
        return this.blockhashHex;
    }
    setBlockhashHex(blockhashHex) {
        this.blockhashHex = blockhashHex;
    }
    getBlockhash() {
        return this.blockhash;
    }
    setBlockhash(blockhash) {
        this.blockhash = blockhash;
    }
    getOutputindex() {
        return this.outputindex;
    }
    setOutputindex(outputindex) {
        this.outputindex = outputindex;
    }
    getSign() {
        return this.sign;
    }
    setSign(sign) {
        this.sign = sign;
    }
    getSigncount() {
        return this.signcount;
    }
    setSigncount(signcount) {
        this.signcount = signcount;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "orderid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "tokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "toaddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "blockhashHex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], PayMultiSign.prototype, "blockhash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], PayMultiSign.prototype, "amount", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSign.prototype, "minsignnumber", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "pubKeyHex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PayMultiSign.prototype, "outputHashHex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSign.prototype, "outputindex", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSign.prototype, "sign", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], PayMultiSign.prototype, "signcount", void 0);
