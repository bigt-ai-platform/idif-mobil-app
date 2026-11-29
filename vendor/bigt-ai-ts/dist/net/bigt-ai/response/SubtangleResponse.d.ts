import { AbstractResponse } from './AbstractResponse';
export declare class SubtangleResponse extends AbstractResponse {
    private subtanglePermissionList;
    static createUserDataResponse(subtanglePermissionList: Map<string, string>[]): SubtangleResponse;
    getSubtanglePermissionList(): Map<string, string>[] | null;
    setSubtanglePermissionList(subtanglePermissionList: Map<string, string>[] | null): void;
}
//# sourceMappingURL=SubtangleResponse.d.ts.map