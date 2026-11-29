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
import { Tokensums } from './Tokensums.js';
import { Sha256Hash } from './Sha256Hash.js';
import { Utils } from '../utils/Utils.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class TokensumsMap extends DataClass {
    constructor() {
        super();
        this.tokensumsMap = new Map();
    }
    hash() {
        return Sha256Hash.of(new Uint8Array(this.toByteArray()));
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            baos.writeBytes(superBytes, 0, superBytes.length);
            // Sort keys to ensure consistent serialization
            const sortedKeys = Array.from(this.tokensumsMap.keys()).sort((a, b) => a.localeCompare(b));
            for (const key of sortedKeys) {
                Utils.writeNBytesString(baos, key);
                const tokensumsBytes = new Uint8Array(this.tokensumsMap.get(key).toByteArray());
                baos.writeBytes(tokensumsBytes, 0, tokensumsBytes.length);
            }
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    getTokensumsMap() {
        return this.tokensumsMap;
    }
    setTokensumsMap(tokensumsMap) {
        this.tokensumsMap = tokensumsMap;
    }
}
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Map, [String, Tokensums]] }),
    __metadata("design:type", Map)
], TokensumsMap.prototype, "tokensumsMap", void 0);
