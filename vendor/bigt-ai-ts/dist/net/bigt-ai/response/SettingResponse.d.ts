import { AbstractResponse } from './AbstractResponse';
export declare class SettingResponse extends AbstractResponse {
    private version;
    static create(version: string): SettingResponse;
    getVersion(): string | null;
    setVersion(version: string | null): void;
}
//# sourceMappingURL=SettingResponse.d.ts.map