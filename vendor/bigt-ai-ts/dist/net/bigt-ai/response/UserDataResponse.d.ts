import { AbstractResponse } from './AbstractResponse';
export declare class UserDataResponse extends AbstractResponse {
    private dataList;
    static createUserDataResponse(dataList: string[]): UserDataResponse;
    getDataList(): string[] | null;
    setDataList(dataList: string[] | null): void;
}
//# sourceMappingURL=UserDataResponse.d.ts.map