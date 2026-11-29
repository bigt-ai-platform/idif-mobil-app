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
/**
 *
 */
export class ContractEventCancel extends SpentBlock {
    constructor(eventBlockHash) {
        super();
        // this is the block hash of the Order Block, which should be canceled
        this.eventBlockHash = null;
        this.setDefault();
        if (eventBlockHash) {
            this.eventBlockHash = eventBlockHash;
        }
    }
    getEventBlockHash() {
        return this.eventBlockHash;
    }
    setEventBlockHash(eventBlockHash) {
        this.eventBlockHash = eventBlockHash;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], ContractEventCancel.prototype, "eventBlockHash", void 0);
