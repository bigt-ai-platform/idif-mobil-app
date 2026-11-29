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
import { NetworkParameters } from '../params/NetworkParameters.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class OrderOpenInfo extends DataClass {
    constructor(targetValue, targetTokenid, beneficiaryPubKey, validToTimeMilli, validFromTimeMilli, side, beneficiaryAddress, orderBaseToken, price, offerValue, offerTokenid) {
        super();
        this.targetValue = 0;
        this.targetTokenid = null;
        this.beneficiaryPubKey = null;
        this.validToTime = null;
        this.validFromTime = null;
        this.beneficiaryAddress = null;
        this.orderBaseToken = null;
        this.price = null;
        this.offerValue = 0;
        this.offerTokenid = null;
        this.setVersion(2);
        if (targetValue !== undefined)
            this.targetValue = targetValue;
        if (targetTokenid)
            this.targetTokenid = targetTokenid;
        if (beneficiaryPubKey)
            this.beneficiaryPubKey = beneficiaryPubKey;
        if (validFromTimeMilli === undefined || validFromTimeMilli === null) {
            this.validFromTime = OrderOpenInfo.FROMTIME;
        }
        else {
            this.validFromTime = Math.floor(validFromTimeMilli / 1000);
        }
        if (validToTimeMilli === undefined || validToTimeMilli === null) {
            this.validToTime = (this.validFromTime || 0) + NetworkParameters.ORDER_TIMEOUT_MAX;
        }
        else {
            this.validToTime = Math.min(Math.floor(validToTimeMilli / 1000), (this.validFromTime || 0) + NetworkParameters.ORDER_TIMEOUT_MAX);
        }
        if (beneficiaryAddress)
            this.beneficiaryAddress = beneficiaryAddress;
        if (orderBaseToken)
            this.orderBaseToken = orderBaseToken;
        if (price !== undefined)
            this.price = price;
        if (offerValue !== undefined)
            this.offerValue = offerValue;
        if (offerTokenid)
            this.offerTokenid = offerTokenid;
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            dos.write(new Uint8Array(super.toByteArray()));
            dos.writeLong(this.targetValue);
            dos.writeLong(this.validToTime || 0);
            dos.writeLong(this.validFromTime || 0);
            dos.writeInt(this.beneficiaryPubKey ? this.beneficiaryPubKey.length : 0);
            if (this.beneficiaryPubKey) {
                dos.write(new Uint8Array(this.beneficiaryPubKey));
            }
            dos.writeBoolean(this.targetTokenid !== null);
            if (this.targetTokenid !== null) {
                const bytes = new TextEncoder().encode(this.targetTokenid);
                dos.writeInt(bytes.length);
                dos.write(new Uint8Array(bytes));
            }
            dos.writeBoolean(this.beneficiaryAddress !== null);
            if (this.beneficiaryAddress !== null) {
                const bytes = new TextEncoder().encode(this.beneficiaryAddress);
                dos.writeInt(bytes.length);
                dos.write(new Uint8Array(bytes));
            }
            dos.writeBoolean(this.orderBaseToken !== null);
            if (this.orderBaseToken !== null) {
                const bytes = new TextEncoder().encode(this.orderBaseToken);
                dos.writeInt(bytes.length);
                dos.write(new Uint8Array(bytes));
            }
            dos.writeLong(this.price || 0);
            dos.writeLong(this.offerValue);
            dos.writeBoolean(this.offerTokenid !== null);
            if (this.offerTokenid !== null) {
                const bytes = new TextEncoder().encode(this.offerTokenid);
                dos.writeInt(bytes.length);
                dos.write(new Uint8Array(bytes));
            }
            dos.close();
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.targetValue = dis.readLong();
        this.validToTime = dis.readLong();
        this.validFromTime = dis.readLong();
        const size = dis.readInt();
        this.beneficiaryPubKey = dis.readBytes(size);
        this.targetTokenid = dis.readNBytesString();
        this.beneficiaryAddress = dis.readNBytesString();
        if (this.getVersion() > 1) {
            this.orderBaseToken = dis.readNBytesString();
            this.price = dis.readLong();
            this.offerValue = dis.readLong();
            this.offerTokenid = dis.readNBytesString();
        }
        else {
            this.orderBaseToken = NetworkParameters.BIGT_AI_TOKENID_STRING;
        }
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
    buy() {
        return this.targetTokenid !== null && this.orderBaseToken !== null && this.targetTokenid !== this.getOrderBaseToken();
    }
    toString() {
        return `OrderOpenInfo  \n targetValue=${this.targetValue}, \n targetTokenid=${this.targetTokenid}` +
            `, \n validToTime=${this.validToTime},  \n validFromTime=${this.validFromTime}` +
            `, \n beneficiaryAddress=${this.beneficiaryAddress} \n offerValue=${this.offerValue}` +
            `, \n offerTokenid=${this.offerTokenid}, \n orderBaseToken=${this.orderBaseToken}` +
            `, \n price=${this.price}`;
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
    getBeneficiaryAddress() {
        return this.beneficiaryAddress;
    }
    setBeneficiaryAddress(beneficiaryAddress) {
        this.beneficiaryAddress = beneficiaryAddress;
    }
    getOrderBaseToken() {
        return this.orderBaseToken;
    }
    setOrderBaseToken(orderBaseToken) {
        this.orderBaseToken = orderBaseToken;
    }
    getPrice() {
        return this.price;
    }
    setPrice(price) {
        this.price = price;
    }
    getBeneficiaryPubKey() {
        return this.beneficiaryPubKey;
    }
    setBeneficiaryPubKey(beneficiaryPubKey) {
        this.beneficiaryPubKey = beneficiaryPubKey;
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
}
OrderOpenInfo.FROMTIME = Math.floor(Date.now() / 1000) - 5;
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderOpenInfo.prototype, "targetValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderOpenInfo.prototype, "targetTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], OrderOpenInfo.prototype, "beneficiaryPubKey", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderOpenInfo.prototype, "validToTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderOpenInfo.prototype, "validFromTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderOpenInfo.prototype, "beneficiaryAddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderOpenInfo.prototype, "orderBaseToken", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderOpenInfo.prototype, "price", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], OrderOpenInfo.prototype, "offerValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], OrderOpenInfo.prototype, "offerTokenid", void 0);
