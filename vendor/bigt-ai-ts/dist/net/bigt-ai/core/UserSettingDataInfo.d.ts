import { DataClass } from './DataClass';
import { UserSettingData } from './UserSettingData';
import { DataInputStream } from '../utils/DataInputStream';
export declare class UserSettingDataInfo extends DataClass {
    private userSettingDatas;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): UserSettingDataInfo;
    getUserSettingDatas(): UserSettingData[];
    setUserSettingDatas(userSettingDatas: UserSettingData[]): void;
}
//# sourceMappingURL=UserSettingDataInfo.d.ts.map