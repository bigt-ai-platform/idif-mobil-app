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
import { Utils } from '../utils/Utils.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class ContractEventInfo extends DataClass {
    constructor(contractTokenid, offerValue, offerTokenid, beneficiaryAddress, validToTimeMilli, validFromTimeMilli, offerSystem) {
        super();
        this.beneficiaryAddress = null;
        this.offerValue = null;
        this.offerTokenid = null;
        this.contractTokenid = null;
        this.offerSystem = null;
        if (contractTokenid)
            this.contractTokenid = contractTokenid;
        if (beneficiaryAddress)
            this.beneficiaryAddress = beneficiaryAddress;
        if (offerValue)
            this.offerValue = BigInt(offerValue);
        if (offerTokenid)
            this.offerTokenid = offerTokenid;
        if (offerSystem)
            this.offerSystem = offerSystem;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            baos.writeBytes(superBytes, 0, superBytes.length);
            baos.writeNBytesString(this.beneficiaryAddress);
            baos.writeNBytesString(this.offerTokenid);
            baos.writeNBytesString(this.contractTokenid);
            baos.writeNBytesString(this.offerSystem);
            // Java ContractEventInfo writes offerValue with Utils.writeNBytes
            // (present flag + int length + BigInteger two's-complement bytes),
            // NOT a fixed 32-byte buffer — a fixed buffer desyncs the server
            // parse (MalformedTransactionDataException).
            baos.writeNBytes(Utils.bigIntToBytes(this.offerValue ?? 0n));
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.beneficiaryAddress = dis.readNBytesString();
        this.offerTokenid = dis.readNBytesString();
        this.contractTokenid = dis.readNBytesString();
        this.offerSystem = dis.readNBytesString();
        // Mirrors Java Utils.readNBytes: present flag + int length + bytes.
        if (dis.readBoolean()) {
            const length = dis.readInt();
            this.offerValue = Utils.bytesToBigInt(dis.readBytes(length));
        }
        else {
            this.offerValue = null;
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
    parseChecked(buf) {
        try {
            return this.parse(buf);
        }
        catch (e) {
            throw new Error(e);
        }
    }
    getBeneficiaryAddress() {
        return this.beneficiaryAddress;
    }
    setBeneficiaryAddress(beneficiaryAddress) {
        this.beneficiaryAddress = beneficiaryAddress;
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
    getContractTokenid() {
        return this.contractTokenid;
    }
    setContractTokenid(contractTokenid) {
        this.contractTokenid = contractTokenid;
    }
    getOfferSystem() {
        return this.offerSystem;
    }
    setOfferSystem(offerSystem) {
        this.offerSystem = offerSystem;
    }
    toString() {
        return `ContractEventInfo [beneficiaryAddress=${this.beneficiaryAddress}, offerValue=${this.offerValue}` +
            `, offerTokenid=${this.offerTokenid}, contractTokenid=${this.contractTokenid}, offerSystem=${this.offerSystem}]`;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventInfo.prototype, "beneficiaryAddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], ContractEventInfo.prototype, "offerValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventInfo.prototype, "offerTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventInfo.prototype, "contractTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventInfo.prototype, "offerSystem", void 0);
