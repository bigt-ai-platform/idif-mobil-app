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
export class PermissionedAddressesResponse extends AbstractResponse {
    constructor() {
        super(...arguments);
        this.multiSignAddresses = null;
        this.domainName = null;
        this.isRootPermissioned = false;
    }
    static create(domainName, isRootPermissioned, multiSignAddresses) {
        const res = new PermissionedAddressesResponse();
        res.domainName = domainName;
        res.isRootPermissioned = isRootPermissioned;
        res.multiSignAddresses = multiSignAddresses;
        return res;
    }
    getMultiSignAddresses() {
        return this.multiSignAddresses;
    }
    setMultiSignAddresses(multiSignAddresses) {
        this.multiSignAddresses = multiSignAddresses;
    }
    getIsRootPermissioned() {
        return this.isRootPermissioned;
    }
    setRootPermissioned(isRootPermissioned) {
        this.isRootPermissioned = isRootPermissioned;
    }
    getDomainName() {
        return this.domainName;
    }
    setDomainName(domainName) {
        this.domainName = domainName;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], PermissionedAddressesResponse.prototype, "multiSignAddresses", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], PermissionedAddressesResponse.prototype, "domainName", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], PermissionedAddressesResponse.prototype, "isRootPermissioned", void 0);
