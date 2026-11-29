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
export class PayMultiSignAddressListResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.payMultiSignAddresses = null;
    }
    static create(payMultiSignAddresses) {
        const res = new PayMultiSignAddressListResponse();
        res.payMultiSignAddresses = payMultiSignAddresses;
        return res;
    }
    getPayMultiSignAddresses() {
        return this.payMultiSignAddresses;
    }
    setPayMultiSignAddresses(payMultiSignAddresses) {
        this.payMultiSignAddresses = payMultiSignAddresses;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], PayMultiSignAddressListResponse.prototype, "payMultiSignAddresses", void 0);
