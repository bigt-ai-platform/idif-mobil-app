import { DataInputStream } from '../utils/DataInputStream';
export declare class UserSettingData {
    private key;
    private value;
    private domain;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): UserSettingData;
    parse(buf: Uint8Array): UserSettingData;
    getKey(): string | null;
    setKey(key: string | null): void;
    getValue(): string | null;
    setValue(value: string | null): void;
    getDomain(): string | null;
    setDomain(domain: string | null): void;
}
//# sourceMappingURL=UserSettingData.d.ts.map