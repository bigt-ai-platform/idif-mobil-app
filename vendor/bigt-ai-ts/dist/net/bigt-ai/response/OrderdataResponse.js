var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { AbstractResponse } from "./AbstractResponse.js";
import { OrderRecord } from "../core/OrderRecord.js";
import { Token } from "../core/Token.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class OrderdataResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.allOrdersSorted = null;
        this.tokennames = null;
    }
    static createOrderRecordResponse(allOrdersSorted, tokennames) {
        const res = new OrderdataResponse();
        res.allOrdersSorted = allOrdersSorted;
        res.tokennames = tokennames;
        return res;
    }
    getAllOrdersSorted() {
        return this.allOrdersSorted;
    }
    setAllOrdersSorted(allOrdersSorted) {
        this.allOrdersSorted = allOrdersSorted;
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
    JsonClassType({ type: () => [Array, [OrderRecord]] }) // OrderRecord[]
    ,
    __metadata("design:type", Array)
], OrderdataResponse.prototype, "allOrdersSorted", void 0);
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Map, [String, Token]] }) // Map<string, Token>
    ,
    __metadata("design:type", Map)
], OrderdataResponse.prototype, "tokennames", void 0);
