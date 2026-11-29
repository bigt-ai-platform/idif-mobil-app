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
import { UserSettingData } from './UserSettingData.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class UserSettingDataInfo extends DataClass {
    constructor() {
        super(...arguments);
        this.userSettingDatas = [];
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            baos.writeBytes(superBytes, 0, superBytes.length);
            baos.writeInt(this.userSettingDatas.length);
            for (const c of this.userSettingDatas) {
                const bytes = new Uint8Array(c.toByteArray());
                baos.writeBytes(bytes, 0, bytes.length);
            }
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.userSettingDatas = [];
        const size = dis.readInt();
        for (let i = 0; i < size; i++) {
            this.userSettingDatas.push(new UserSettingData().parseDIS(dis));
        }
        return this;
    }
    parse(buf) {
        const bain = new DataInputStream(new Uint8Array(buf));
        try {
            this.parseDIS(bain);
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    getUserSettingDatas() {
        return this.userSettingDatas;
    }
    setUserSettingDatas(userSettingDatas) {
        this.userSettingDatas = userSettingDatas;
    }
}
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Array, [UserSettingData]] }),
    __metadata("design:type", Array)
], UserSettingDataInfo.prototype, "userSettingDatas", void 0);
