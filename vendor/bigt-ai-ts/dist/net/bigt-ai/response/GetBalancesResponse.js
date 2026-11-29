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
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class GetBalancesResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.outputs = null;
        this.balance = null;
        this.tokennames = null;
    }
    static create(coinbalance, outputs, tokennames) {
        const res = new GetBalancesResponse();
        res.outputs = outputs;
        res.balance = coinbalance;
        res.tokennames = tokennames;
        return res;
    }
    getOutputs() {
        return this.outputs;
    }
    getBalance() {
        return this.balance;
    }
    getTokennames() {
        return this.tokennames;
    }
    setTokennames(tokennames) {
        this.tokennames = tokennames;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], GetBalancesResponse.prototype, "outputs", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], GetBalancesResponse.prototype, "balance", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Map)
], GetBalancesResponse.prototype, "tokennames", void 0);
