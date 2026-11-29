var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { SpentBlock } from './SpentBlock.js';
import { Sha256Hash } from './Sha256Hash.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
;
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class TXReward extends SpentBlock {
    constructor(hash, confirmed, spent, prevBlockHash, spenderblockhash, difficulty, chainLength) {
        super();
        this.prevBlockHash = null;
        this.difficulty = 0;
        this.chainLength = 0;
        if (hash)
            this.setBlockHash(hash);
        if (confirmed !== undefined)
            this.setConfirmed(confirmed);
        if (spent !== undefined)
            this.setSpent(spent);
        if (prevBlockHash)
            this.prevBlockHash = prevBlockHash;
        if (spenderblockhash)
            this.setSpenderBlockHash(spenderblockhash);
        if (difficulty !== undefined)
            this.difficulty = difficulty;
        if (chainLength !== undefined)
            this.chainLength = chainLength;
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = super.toByteArray();
            dos.write(new Uint8Array(superBytes));
            const prevBlockHashBytes = this.prevBlockHash ? this.prevBlockHash.getBytes() : Sha256Hash.ZERO_HASH.getBytes();
            dos.writeBytes(prevBlockHashBytes, 0, prevBlockHashBytes.length);
            dos.writeLong(this.difficulty);
            dos.writeLong(this.chainLength);
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.prevBlockHash = Sha256Hash.wrap(dis.readBytes(32));
        this.difficulty = dis.readLong();
        this.chainLength = dis.readLong();
        return this;
    }
    parse(buf) {
        const bain = new DataInputStream(buf);
        try {
            this.parseDIS(bain);
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    getDifficulty() {
        return this.difficulty;
    }
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
    }
    getChainLength() {
        return this.chainLength;
    }
    setChainLength(chainLength) {
        this.chainLength = chainLength;
    }
    getPrevBlockHash() {
        return this.prevBlockHash;
    }
    setPrevBlockHash(prevBlockHash) {
        this.prevBlockHash = prevBlockHash;
    }
    toString() {
        return `TXReward [prevBlockHash=${this.prevBlockHash}, \n difficulty=${this.difficulty}, \n chainLength=` +
            `${this.chainLength}]`;
    }
    hashCode() {
        let result = super.hashCode();
        result = 31 * result + (this.prevBlockHash ? this.prevBlockHash.hashCode() : 0);
        result = 31 * result + this.difficulty;
        result = 31 * result + this.chainLength;
        return result;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (!super.equals(obj))
            return false;
        if (this.constructor !== obj.constructor)
            return false;
        const other = obj;
        return this.chainLength === other.chainLength && this.difficulty === other.difficulty &&
            (this.prevBlockHash === other.prevBlockHash || (this.prevBlockHash !== null && other.prevBlockHash !== null && this.prevBlockHash.equals(other.prevBlockHash)));
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], TXReward.prototype, "prevBlockHash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], TXReward.prototype, "difficulty", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], TXReward.prototype, "chainLength", void 0);
