var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { AbstractResponse } from './AbstractResponse.js';
import { UTXO } from '../core/UTXO.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class OutputsDetailsResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.outputs = null;
        this.outputsMultis = null;
    }
    static create(arg) {
        const res = new OutputsDetailsResponse();
        if (Array.isArray(arg)) {
            res.outputsMultis = arg;
        }
        else {
            res.outputs = arg;
        }
        return res;
    }
    getOutputs() {
        return this.outputs;
    }
    getOutputsMultis() {
        return this.outputsMultis;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", UTXO)
], OutputsDetailsResponse.prototype, "outputs", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], OutputsDetailsResponse.prototype, "outputsMultis", void 0);
