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
import { SpentBlock } from './SpentBlock.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class ContractEventRecord extends SpentBlock {
    constructor(collectinghash, contractTokenid, targetValue, targetTokenid, beneficiaryAddress, validFromTimeMilli, validToTimeMilli, spendBlockHash, spendTxHash, confirmed, time, spent, spendPending, spendPendingTime, blockHashHex, hashHex, index, coinbase, address, fromaddress, tokenId, minimumsign, zero, multiSig, scriptHex, blockHash, confirmedTimeMilli, domainName) {
        super();
        this.collectinghash = null;
        this.contractTokenid = null;
        this.targetValue = null;
        this.targetTokenid = null;
        this.beneficiaryAddress = null;
        if (blockHash)
            this.setBlockHash(blockHash);
        if (collectinghash)
            this.collectinghash = collectinghash;
        if (confirmed !== undefined)
            this.setConfirmed(confirmed);
        if (spent !== undefined)
            this.setSpent(spent);
        if (blockHash)
            this.setSpenderBlockHash(blockHash);
        if (targetValue)
            this.targetValue = targetValue;
        if (targetTokenid)
            this.targetTokenid = targetTokenid;
        if (beneficiaryAddress)
            this.beneficiaryAddress = beneficiaryAddress;
        if (contractTokenid)
            this.contractTokenid = contractTokenid;
    }
    static cloneOrderRecord(old) {
        return new ContractEventRecord(old.getCollectinghash() || undefined, old.getContractTokenid() || undefined, old.getTargetValue() || undefined, old.getTargetTokenid() || undefined, old.getBeneficiaryAddress() || undefined, undefined, // validFromTimeMilli
        undefined, // validToTimeMilli
        undefined, // spendBlockHash
        undefined, // spendTxHash
        old.isConfirmed(), undefined, // time
        old.isSpent(), undefined, // spendPending
        undefined, // spendPendingTime
        undefined, // blockHashHex
        undefined, // hashHex
        undefined, // index
        undefined, // coinbase
        undefined, // address
        undefined, // fromaddress
        undefined, // tokenId
        undefined, // minimumsign
        undefined, // zero
        undefined, // multiSig
        undefined, // scriptHex
        old.getBlockHash() || undefined, undefined // confirmedTimeMilli
        // domainName is omitted
        );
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
    getBeneficiaryAddress() {
        return this.beneficiaryAddress;
    }
    setBeneficiaryAddress(beneficiaryAddress) {
        this.beneficiaryAddress = beneficiaryAddress;
    }
    getContractTokenid() {
        return this.contractTokenid;
    }
    setContractTokenid(contractTokenid) {
        this.contractTokenid = contractTokenid;
    }
    getCollectinghash() {
        return this.collectinghash;
    }
    setCollectinghash(collectinghash) {
        this.collectinghash = collectinghash;
    }
    toString() {
        return `ContractEventRecord [ beneficiaryAddress=${this.beneficiaryAddress}, collectinghash=${this.collectinghash}` +
            `, contractTokenid=${this.contractTokenid}, targetValue=${this.targetValue}, targetTokenid=${this.targetTokenid}` +
            `${super.toString()}]`;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], ContractEventRecord.prototype, "collectinghash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventRecord.prototype, "contractTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], ContractEventRecord.prototype, "targetValue", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventRecord.prototype, "targetTokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ContractEventRecord.prototype, "beneficiaryAddress", void 0);
