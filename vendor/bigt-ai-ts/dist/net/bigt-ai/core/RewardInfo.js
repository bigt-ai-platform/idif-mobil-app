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
import { Sha256Hash } from './Sha256Hash.js';
import { Utils } from '../utils/Utils.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class RewardInfo extends DataClass {
    constructor(prevRewardHash, difficultyTargetReward, blocks, chainlength) {
        super();
        this.chainlength = 0;
        this.prevRewardHash = null;
        this.blocks = new Set();
        this.difficultyTargetReward = 0;
        this.ordermatchingResult = null;
        this.miningResult = null;
        if (prevRewardHash)
            this.prevRewardHash = prevRewardHash;
        if (difficultyTargetReward !== undefined)
            this.difficultyTargetReward = difficultyTargetReward;
        if (blocks)
            this.blocks = blocks;
        if (chainlength !== undefined)
            this.chainlength = chainlength;
    }
    getWork() {
        const target = this.getDifficultyTargetAsInteger();
        // Convert to native bigint division
        return RewardInfo.LARGEST_HASH / (target + 1n);
    }
    getDifficultyTargetAsInteger() {
        return Utils.decodeCompactBits(this.difficultyTargetReward);
    }
    setPrevRewardHash(prevRewardHash) {
        this.prevRewardHash = prevRewardHash;
    }
    getPrevRewardHash() {
        return this.prevRewardHash;
    }
    getBlocks() {
        return this.blocks;
    }
    setBlocks(blocks) {
        this.blocks = blocks;
    }
    getChainlength() {
        return this.chainlength;
    }
    setChainlength(chainlength) {
        this.chainlength = chainlength;
    }
    getDifficultyTargetReward() {
        return this.difficultyTargetReward;
    }
    setDifficultyTargetReward(difficultyTargetReward) {
        this.difficultyTargetReward = difficultyTargetReward;
    }
    getMiningResult() {
        return this.miningResult;
    }
    setMiningResult(miningResult) {
        this.miningResult = miningResult;
    }
    getOrdermatchingResult() {
        return this.ordermatchingResult;
    }
    setOrdermatchingResult(ordermatchingResult) {
        this.ordermatchingResult = ordermatchingResult;
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            dos.writeLong(this.chainlength);
            const prevRewardHashBytes = this.prevRewardHash ? this.prevRewardHash.getBytes() : Sha256Hash.ZERO_HASH.getBytes();
            dos.writeBytes(prevRewardHashBytes, 0, prevRewardHashBytes.length);
            dos.writeInt(this.blocks.size);
            for (const bHash of this.blocks) {
                const bytes = bHash.getBytes();
                dos.writeBytes(bytes, 0, bytes.length);
            }
            dos.writeLong(this.difficultyTargetReward);
            dos.writeBoolean(this.ordermatchingResult !== null);
            if (this.ordermatchingResult !== null) {
                const bytes = this.ordermatchingResult.getBytes();
                dos.writeBytes(bytes, 0, bytes.length);
            }
            dos.writeBoolean(this.miningResult !== null);
            if (this.miningResult !== null) {
                const bytes = this.miningResult.getBytes();
                dos.writeBytes(bytes, 0, bytes.length);
            }
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    parseChecked(buf) {
        try {
            return this.parse(buf);
        }
        catch (e) {
            throw new Error(e);
        }
    }
    parse(buf) {
        const bain = new DataInputStream(new Uint8Array(buf));
        const r = new RewardInfo();
        try {
            r.chainlength = bain.readLong();
            r.prevRewardHash = Sha256Hash.wrap(bain.readBytes(32));
            const blocksSize = bain.readInt();
            r.blocks = new Set();
            for (let i = 0; i < blocksSize; ++i) {
                const hash = Sha256Hash.wrap(bain.readBytes(32));
                if (hash !== null) {
                    r.blocks.add(hash);
                }
            }
            r.difficultyTargetReward = bain.readLong();
            const hasOrderMatching = bain.readBoolean();
            if (hasOrderMatching) {
                r.ordermatchingResult = Sha256Hash.wrap(bain.readBytes(32));
            }
            const hasMiningReward = bain.readBoolean();
            if (hasMiningReward) {
                r.miningResult = Sha256Hash.wrap(bain.readBytes(32));
            }
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return r;
    }
    toString() {
        return `RewardInfo  \n chainlength=${this.chainlength}, \n prevRewardHash=${this.prevRewardHash}` +
            `, \n prevRewardDifficulty=${this.difficultyTargetReward}` +
            `, \n referenced block size =${this.blocks.size}]`;
    }
}
RewardInfo.LARGEST_HASH = 1n << 256n;
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], RewardInfo.prototype, "chainlength", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], RewardInfo.prototype, "prevRewardHash", void 0);
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Set, [Sha256Hash]] }),
    __metadata("design:type", Set)
], RewardInfo.prototype, "blocks", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], RewardInfo.prototype, "difficultyTargetReward", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], RewardInfo.prototype, "ordermatchingResult", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], RewardInfo.prototype, "miningResult", void 0);
