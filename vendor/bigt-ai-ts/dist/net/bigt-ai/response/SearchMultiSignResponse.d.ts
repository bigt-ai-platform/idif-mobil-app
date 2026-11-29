import { AbstractResponse } from './AbstractResponse';
export declare class SearchMultiSignResponse extends AbstractResponse {
    private multiSignList;
    static createSearchMultiSignResponse(multiSignList: Map<string, any>[]): SearchMultiSignResponse;
    getMultiSignList(): Map<string, any>[];
    setMultiSignList(multiSignList: Map<string, any>[]): void;
}
//# sourceMappingURL=SearchMultiSignResponse.d.ts.map