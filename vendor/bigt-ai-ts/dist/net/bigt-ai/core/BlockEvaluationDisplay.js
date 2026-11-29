var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BlockEvaluation } from './BlockEvaluation.js';
import { BlockType } from './BlockType.js';
import { BlockMCMC } from './BlockMCMC.js';
import { ProbabilityBlock } from '../utils/ProbabilityBlock.js';
import { NetworkParameters } from '../params/NetworkParameters.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class BlockEvaluationDisplay extends BlockEvaluation {
    setMcmcWithDefault(mcmc) {
        if (mcmc === null) {
            this.mcmc = BlockMCMC.defaultBlockMCMC(this.getBlockHash());
        }
        else {
            this.mcmc = mcmc;
        }
        this.setNormalizeRating();
    }
    constructor(other) {
        super();
        this.blockType = null;
        this.latestchainnumber = 0;
        this.mcmc = null;
        this.totalrating = 0;
        if (other) {
            this.setBlockHash(other.getBlockHash());
            this.setHeight(other.getHeight());
            this.setMilestone(other.getMilestone());
            this.setMilestoneLastUpdateTime(other.getMilestoneLastUpdateTime());
            this.setInsertTime(other.getInsertTime());
            this.setSolid(other.getSolid());
            this.setConfirmed(other.isConfirmed());
        }
    }
    getBlockType() {
        return this.blockType;
    }
    setBlockType(blockType) {
        this.blockType = blockType;
    }
    static build(blockhash, height, milestone, milestoneLastUpdateTime, insertTime, solid, confirmed) {
        const blockEvaluation = new BlockEvaluationDisplay();
        blockEvaluation.setBlockHash(blockhash);
        blockEvaluation.setHeight(height);
        blockEvaluation.setMilestone(milestone);
        blockEvaluation.setMilestoneLastUpdateTime(milestoneLastUpdateTime);
        blockEvaluation.setInsertTime(insertTime);
        blockEvaluation.setSolid(solid);
        blockEvaluation.setConfirmed(confirmed);
        return blockEvaluation;
    }
    static buildDisplay(blockhash, height, milestone, milestoneLastUpdateTime, insertTime, blocktype, solid, confirmed, latestchainnumber) {
        const blockEvaluation = new BlockEvaluationDisplay();
        blockEvaluation.setBlockHash(blockhash);
        blockEvaluation.setHeight(height);
        blockEvaluation.setMilestone(milestone);
        blockEvaluation.setMilestoneLastUpdateTime(milestoneLastUpdateTime);
        blockEvaluation.setInsertTime(insertTime);
        blockEvaluation.setBlockTypeInt(blocktype);
        blockEvaluation.setSolid(solid);
        blockEvaluation.setConfirmed(confirmed);
        blockEvaluation.setLatestchainnumber(latestchainnumber);
        return blockEvaluation;
    }
    setBlockTypeInt(blocktype) {
        this.setBlockType(blocktype);
    }
    setNormalizeRating() {
        if (this.getMilestone() > 0) {
            let diff = this.latestchainnumber - this.getMilestone() + 1;
            if (diff > 100) {
                diff = 100;
            }
            const attact = ProbabilityBlock.attackerSuccessProbability(0.3, diff);
            this.totalrating = parseFloat((100 * (1.0 - attact)).toFixed(2));
        }
        else {
            this.totalrating = parseFloat((this.mcmc.getRating() * 37 / NetworkParameters.NUMBER_RATING_TIPS).toFixed(2));
        }
    }
    getLatestchainnumber() {
        return this.latestchainnumber;
    }
    setLatestchainnumber(latestchainnumber) {
        this.latestchainnumber = latestchainnumber;
    }
    getMcmc() {
        return this.mcmc;
    }
    setMcmc(mcmc) {
        this.mcmc = mcmc;
    }
    getTotalrating() {
        return this.totalrating;
    }
    setTotalrating(totalrating) {
        this.totalrating = totalrating;
    }
    toString() {
        return ` blockType=${this.blockType}, latestchainnumber=${this.latestchainnumber} ${super.toString()}`;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], BlockEvaluationDisplay.prototype, "blockType", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], BlockEvaluationDisplay.prototype, "latestchainnumber", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BlockMCMC)
], BlockEvaluationDisplay.prototype, "mcmc", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], BlockEvaluationDisplay.prototype, "totalrating", void 0);
