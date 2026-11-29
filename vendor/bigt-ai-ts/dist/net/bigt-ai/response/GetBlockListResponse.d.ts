import { AbstractResponse } from './AbstractResponse';
export declare class GetBlockListResponse extends AbstractResponse {
    private blockbytelist;
    static create(blockbytelist: Uint8Array[]): GetBlockListResponse;
    getBlockbytelist(): Uint8Array[] | null;
    setBlockbytelist(blockbytelist: Uint8Array[] | null): void;
}
//# sourceMappingURL=GetBlockListResponse.d.ts.map