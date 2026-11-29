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
export class AbstractResponse {
    constructor() {
        this.errorcode = null;
        this.message = null;
        this.duration = null;
    }
    getMessage() {
        return this.message;
    }
    setMessage(message) {
        this.message = message;
    }
    getErrorcode() {
        return this.errorcode;
    }
    setErrorcode(errorcode) {
        this.errorcode = errorcode;
    }
    static createEmptyResponse() {
        return new Emptyness();
    }
    getDuration() {
        return this.duration ?? 0;
    }
    setDuration(duration) {
        this.duration = duration;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], AbstractResponse.prototype, "errorcode", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], AbstractResponse.prototype, "message", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], AbstractResponse.prototype, "duration", void 0);
class Emptyness extends AbstractResponse {
}
