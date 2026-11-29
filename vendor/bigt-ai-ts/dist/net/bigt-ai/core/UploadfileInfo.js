var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DataClass } from './DataClass.js';
import { Uploadfile } from './Uploadfile.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class UploadfileInfo extends DataClass {
    constructor() {
        super(...arguments);
        this.fUploadfiles = [];
    }
    toByteArray() {
        try {
            const jsonStr = JSON.stringify(this);
            return new TextEncoder().encode(jsonStr);
        }
        catch (e) {
            throw new Error(e);
        }
    }
    parse(buf) {
        const jsonStr = new TextDecoder('utf-8').decode(buf);
        const uploadfileInfo = JSON.parse(jsonStr);
        if (uploadfileInfo === null) {
            return this;
        }
        this.fUploadfiles = uploadfileInfo.getfUploadfiles();
        return this;
    }
    getfUploadfiles() {
        return this.fUploadfiles;
    }
    setfUploadfiles(fUploadfiles) {
        this.fUploadfiles = fUploadfiles;
    }
}
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Array, [Uploadfile]] }),
    __metadata("design:type", Array)
], UploadfileInfo.prototype, "fUploadfiles", void 0);
