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
export class SearchMultiSignResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.multiSignList = [];
    }
    static createSearchMultiSignResponse(multiSignList) {
        const res = new SearchMultiSignResponse();
        res.multiSignList = multiSignList;
        return res;
    }
    getMultiSignList() {
        return this.multiSignList;
    }
    setMultiSignList(multiSignList) {
        this.multiSignList = multiSignList;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], SearchMultiSignResponse.prototype, "multiSignList", void 0);
