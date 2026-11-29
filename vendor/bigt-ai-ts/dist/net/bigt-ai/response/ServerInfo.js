var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
export class ServerInfo {
    constructor() {
        this.url = null;
        this.servertype = null;
        this.chain = null;
        this.status = null;
    }
    getUrl() {
        return this.url;
    }
    setUrl(url) {
        this.url = url;
    }
    getServertype() {
        return this.servertype;
    }
    setServertype(servertype) {
        this.servertype = servertype;
    }
    getChain() {
        return this.chain;
    }
    setChain(chain) {
        this.chain = chain;
    }
    getStatus() {
        return this.status;
    }
    setStatus(status) {
        this.status = status;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ServerInfo.prototype, "url", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ServerInfo.prototype, "servertype", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ServerInfo.prototype, "chain", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], ServerInfo.prototype, "status", void 0);
