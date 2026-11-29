var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Coin } from './Coin.js';
import { Script } from '../script/Script.js';
import { Sha256Hash } from './Sha256Hash.js';
import { MemoInfo } from './MemoInfo.js';
import { Utils } from '../utils/Utils.js';
import { SpentBlock } from './SpentBlock.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
/**
 * A UTXO message contains the information necessary to check a spending
 * transaction.
 */
export class UTXO extends SpentBlock {
    constructor(hash, index, value, coinbase, script, address, blockhash, fromaddress, memo, tokenid, spent, confirmed, spendPending, minimumsign, spendPendingTime, time, spenderBlockHash) {
        super();
        this.value = new Coin(); // Default to empty coin instead of null
        this.script = new Script(new Uint8Array()); // Default to empty script
        this.hash = Sha256Hash.ZERO_HASH; // Default to empty hash
        this.index = 0;
        this.coinbase = false;
        this.address = ""; // Default to empty string instead of null
        this.fromaddress = ""; // Default to empty string instead of null
        this.spendPending = false;
        this.spendPendingTime = 0;
        this.tokenId = ""; // Default to empty string instead of null
        this.minimumsign = 0;
        this.memo = ""; // Default to empty string instead of null
        this.value = value ?? new Coin();
        this.script = script ?? new Script(new Uint8Array());
        this.hash = hash ?? Sha256Hash.ZERO_HASH;
        this.index = index ?? 0;
        this.coinbase = coinbase ?? false;
        this.address = address ?? "";
        this.fromaddress = fromaddress ?? "";
        this.spendPending = spendPending ?? false;
        this.spendPendingTime = spendPendingTime ?? 0;
        this.tokenId = tokenid ?? "";
        this.minimumsign = minimumsign ?? 0;
        this.memo = memo ?? "";
        // Set properties from superclass if provided
        if (blockhash)
            this.setBlockHash(blockhash);
        if (spent !== undefined)
            this.setSpent(spent);
        if (spenderBlockHash)
            this.setSpenderBlockHash(spenderBlockHash);
        if (confirmed !== undefined)
            this.setConfirmed(confirmed);
        if (time !== undefined)
            this.setTime(time);
    }
    keyAsString() {
        return `${this.getBlockHashHex()}-${Utils.HEX.encode(this.hash.getBytes())}-${this.index}`;
    }
    getSpendPendingTime() {
        return this.spendPendingTime;
    }
    isZero() {
        return this.value.isZero();
    }
    setSpendPendingTime(spendPendingTime) {
        this.spendPendingTime = spendPendingTime;
    }
    setScriptHex(scriptHex) {
        this.script = new Script(Utils.HEX.decode(scriptHex));
    }
    setHashHex(hashHex) {
        const hash = Sha256Hash.wrap(new Uint8Array(Utils.HEX.decode(hashHex)));
        if (hash !== null) {
            this.hash = hash;
        }
    }
    setValue(value) {
        this.value = value;
    }
    setHash(hash) {
        this.hash = hash;
    }
    setIndex(index) {
        this.index = index;
    }
    setCoinbase(coinbase) {
        this.coinbase = coinbase;
    }
    setAddress(address) {
        this.address = address;
    }
    isMultiSig() {
        return this.minimumsign > 1;
    }
    getTokenId() {
        return this.tokenId;
    }
    setTokenid(tokenid) {
        this.tokenId = tokenid;
    }
    getTokenidBuf() {
        return this.tokenId ? Utils.HEX.decode(this.tokenId) : new Uint8Array();
    }
    getFromaddress() {
        return this.fromaddress;
    }
    setFromaddress(fromaddress) {
        this.fromaddress = fromaddress;
    }
    memoToString() {
        return this.memo ? MemoInfo.parseToString(this.memo) : "";
    }
    getValue() {
        return this.value;
    }
    getScript() {
        return this.script;
    }
    setScript(script) {
        this.script = script;
    }
    getScriptHex() {
        return Utils.HEX.encode(this.script.getProgram());
    }
    getTxHash() {
        return this.hash;
    }
    getHashHex() {
        return Utils.HEX.encode(this.hash.getBytes());
    }
    getIndex() {
        return this.index;
    }
    isCoinbase() {
        return this.coinbase;
    }
    getAddress() {
        return this.address;
    }
    toStringShort() {
        return `UTXO ${this.value} (${this.hash}:${this.index})`;
    }
    toString() {
        return `UTXO [value=${this.value}, \n script=${this.script}, \n hash=${this.hash}, \n index=${this.index}` +
            `, coinbase=${this.coinbase}, \n address=${this.address}, \n fromaddress=${this.fromaddress}` +
            `, \n time=${Utils.dateTimeFormat(this.getTime() * 1000)}` +
            `, \n memo=${this.memo} \n confirmed=${this.isConfirmed()}` +
            `, \n spent=${this.isSpent()} \n spendPending=${this.spendPending}` +
            `, \n spendPendingTime=${this.spendPendingTime}` +
            `, \n spenderBlockHash=${this.getSpenderBlockHash()} \n tokenId=${this.tokenId}` +
            `, \n minimumsign=${this.minimumsign} \n ]`;
    }
    hashCode() {
        let result = 17;
        result = 31 * result + this.index;
        result = 31 * result + this.hash.hashCode();
        result = 31 * result + (this.getBlockHash()?.hashCode() ?? 0);
        return result;
    }
    equals(o) {
        if (this === o)
            return true;
        if (o === null || !(o instanceof UTXO))
            return false;
        const other = o;
        const thisBlockHash = this.getBlockHash();
        const otherBlockHash = other.getBlockHash();
        return this.getIndex() === other.getIndex() &&
            this.getTxHash().equals(other.getTxHash()) &&
            (thisBlockHash === otherBlockHash ||
                (thisBlockHash !== null && otherBlockHash !== null && thisBlockHash.equals(otherBlockHash)));
    }
    getMemo() {
        return this.memo;
    }
    setMemo(memo) {
        this.memo = memo;
    }
    isSpendPending() {
        return this.spendPending;
    }
    setSpendPending(spendPending) {
        this.spendPending = spendPending;
    }
    getMinimumsign() {
        return this.minimumsign;
    }
    setMinimumsign(minimumsign) {
        this.minimumsign = minimumsign;
    }
    static fromJSONObject(data) {
        //  console.log("Creating UTXO from JSON:", JSON.stringify(data, null, 2));
        const utxo = new UTXO();
        Object.assign(utxo, data);
        if (data.value) {
            utxo.setValue(Coin.fromJSON(data.value));
        }
        if (data.scriptHex) {
            utxo.setScriptHex(data.scriptHex);
        }
        // Handle hashHex property
        if (data.hashHex) {
            utxo.setHashHex(data.hashHex);
            utxo.hash = Sha256Hash.wrap(new Uint8Array(Utils.HEX.decode(data.hashHex)));
        }
        // Handle hashHex property
        if (data.blockHashHex) {
            utxo.setBlockHash(Sha256Hash.wrap(new Uint8Array(Utils.HEX.decode(data.blockHashHex))));
        }
        return utxo;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Coin)
], UTXO.prototype, "value", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Script)
], UTXO.prototype, "script", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], UTXO.prototype, "hash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], UTXO.prototype, "index", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], UTXO.prototype, "coinbase", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], UTXO.prototype, "address", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], UTXO.prototype, "fromaddress", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], UTXO.prototype, "spendPending", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], UTXO.prototype, "spendPendingTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], UTXO.prototype, "tokenId", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], UTXO.prototype, "minimumsign", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], UTXO.prototype, "memo", void 0);
