var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
/*
 * Block may contains data with the dataClassName and the class has a version number
 */
export class DataClass {
    constructor() {
        this.version = 1; // Change to protected to allow access in subclasses for Jackson-js
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            baos.writeLong(this.version);
            baos.close();
        }
        catch (e) {
            throw new Error(e.message || 'Error during serialization');
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        this.version = dis.readLong();
        return this;
    }
    getVersion() {
        return this.version;
    }
    setVersion(version) {
        this.version = version;
    }
    hashCode() {
        return this.version;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (obj == null || this.constructor !== obj.constructor)
            return false;
        const other = obj;
        return this.version === other.version;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], DataClass.prototype, "version", void 0);
