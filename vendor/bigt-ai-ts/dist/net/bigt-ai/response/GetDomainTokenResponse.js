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
import { Token } from '../core/Token.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class GetDomainTokenResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.domainNameToken = null;
    }
    getdomainNameToken() {
        return this.domainNameToken;
    }
    setdomainNameToken(domainNameToken) {
        this.domainNameToken = domainNameToken;
    }
    static createGetDomainBlockHashResponse(domainNameToken) {
        const res = new GetDomainTokenResponse();
        res.domainNameToken = domainNameToken;
        return res;
    }
}
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Token] }),
    __metadata("design:type", Token)
], GetDomainTokenResponse.prototype, "domainNameToken", void 0);
