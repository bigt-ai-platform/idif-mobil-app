var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Sha256Hash } from "./Sha256Hash.js";
import { SpentBlock } from "./SpentBlock.js";
import { Side } from "./Side.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class OrderRecord extends SpentBlock {
    constructor(initialBlockHash, issuingMatcherBlockHash, offerValue, offerTokenid, confirmed, spent, spenderBlockHash, targetValue, targetTokenid, beneficiaryPubKey, validToTime, validFromTime, side, beneficiaryAddress, orderBaseToken, price, tokenDecimals) {
        super();
        this.issuingMatcherBlockHash = null;
        this.offerValue = 0;
        this.offerTokenid = null;
        this.targetValue = 0;
        this.targetTokenid = null;
        this.beneficiaryPubKey = null;
        this.beneficiaryAddress = null;
        this.validToTime = null;
        this.validFromTime = null;
        this.side = null;
        this.orderBaseToken = null;
        this.tokenDecimals = 0;
        this.price = null;
        this.cancelPending = false;
        this.blockHashHex = null;
        if (initialBlockHash)
            this.setBlockHash(initialBlockHash);
        if (issuingMatcherBlockHash)
            this.issuingMatcherBlockHash = issuingMatcherBlockHash;
        if (offerValue !== undefined)
            this.offerValue = offerValue;
        if (offerTokenid)
            this.offerTokenid = offerTokenid;
        if (confirmed !== undefined)
            this.setConfirmed(confirmed);
        if (spent !== undefined)
            this.setSpent(spent);
        if (spenderBlockHash)
            this.setSpenderBlockHash(spenderBlockHash);
        if (targetValue !== undefined)
            this.targetValue = targetValue;
        if (targetTokenid)
            this.targetTokenid = targetTokenid;
        if (beneficiaryPubKey)
            this.beneficiaryPubKey = beneficiaryPubKey;
        if (validToTime !== undefined)
            this.validToTime = validToTime;
        if (validFromTime !== undefined)
            this.validFromTime = validFromTime;
        if (side) {
            if (side === 'BUY')
                this.side = Side.BUY;
            else if (side === 'SELL')
                this.side = Side.SELL;
        }
        if (beneficiaryAddress)
            this.beneficiaryAddress = beneficiaryAddress;
        if (orderBaseToken)
            this.orderBaseToken = orderBaseToken;
        if (price !== undefined)
            this.price = price;
        if (tokenDecimals !== undefined)
            this.tokenDecimals = tokenDecimals;
    }
    static cloneOrderRecord(old) {
        return new OrderRecord(old.getBlockHash() || undefined, old.issuingMatcherBlockHash || undefined, old.offerValue, old.offerTokenid || undefined, old.isConfirmed(), old.isSpent(), old.getSpenderBlockHash() || undefined, old.targetValue, old.targetTokenid || undefined, old.beneficiaryPubKey || undefined, old.validToTime || undefined, old.validFromTime || undefined, old.side ? old.side.toString() : undefined, old.beneficiaryAddress || undefined, old.getOrderBaseToken() || undefined, old.getPrice() || undefined, old.getTokenDecimals());
    }
    getPrice() {
        return this.price;
    }
    setPrice(price) {
        this.price = price;
    }
    isTimeouted(blockTime) {
        return this.validToTime !== null && blockTime > this.validToTime;
    }
    isValidYet(blockTime) {
        return this.validFromTime !== null && blockTime >= this.validFromTime;
    }
    getIssuingMatcherBlockHash() {
        return this.issuingMatcherBlockHash;
    }
    setIssuingMatcherBlockHash(issuingMatcherBlockHash) {
        this.issuingMatcherBlockHash = issuingMatcherBlockHash;
    }
    getOfferValue() {
        return this.offerValue;
    }
    setOfferValue(offerValue) {
        this.offerValue = offerValue;
    }
    getOfferTokenid() {
        return this.offerTokenid;
    }
    setOfferTokenid(offerTokenid) {
        this.offerTokenid = offerTokenid;
    }
    getTargetValue() {
        return this.targetValue;
    }
    setTargetValue(targetValue) {
        this.targetValue = targetValue;
    }
    getTargetTokenid() {
        return this.targetTokenid;
    }
    setTargetTokenid(targetTokenid) {
        this.targetTokenid = targetTokenid;
    }
    getBeneficiaryPubKey() {
        return this.beneficiaryPubKey;
    }
    getValidToTime() {
        return this.validToTime;
    }
    setValidToTime(validToTime) {
        this.validToTime = validToTime;
    }
    getValidFromTime() {
        return this.validFromTime;
    }
    setValidFromTime(validFromTime) {
        this.validFromTime = validFromTime;
    }
    getSide() {
        return this.side;
    }
    setSide(side) {
        this.side = side;
    }
    getBeneficiaryAddress() {
        return this.beneficiaryAddress;
    }
    setBeneficiaryAddress(beneficiaryAddress) {
        this.beneficiaryAddress = beneficiaryAddress;
    }
    isCancelPending() {
        return this.cancelPending;
    }
    setCancelPending(cancelPending) {
        this.cancelPending = cancelPending;
    }
    getOrderBaseToken() {
        return this.orderBaseToken;
    }
    setOrderBaseToken(orderBaseToken) {
        this.orderBaseToken = orderBaseToken;
    }
    getTokenDecimals() {
        return this.tokenDecimals;
    }
    toString() {
        return (`OrderRecord [ price=${this.price} , side=${this.side} , offerValue=${this.offerValue}` +
            `, offerTokenid=${this.offerTokenid}, targetValue=${this.targetValue}, targetTokenid=${this.targetTokenid}` +
            `, beneficiaryAddress=${this.beneficiaryAddress}, validToTime=${this.validToTime}, validFromTime=${this.validFromTime}` +
            `, issuingMatcherBlockHash=${this.issuingMatcherBlockHash} ${super.toString()}]`);
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], OrderRecord.prototype, "issuingMatcherBlockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "offerValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "offerTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "targetValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "targetTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], OrderRecord.prototype, "beneficiaryPubKey", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "beneficiaryAddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "validToTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "validFromTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "side", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "orderBaseToken", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "tokenDecimals", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderRecord.prototype, "price", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], OrderRecord.prototype, "cancelPending", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderRecord.prototype, "blockHashHex", void 0);
