import { AbstractResponse } from './AbstractResponse';
import { MultiSignAddress } from '../core/MultiSignAddress';
export declare class GetMultiSignAddressResponse extends AbstractResponse {
    private list;
    static create(list: MultiSignAddress[]): GetMultiSignAddressResponse;
    getList(): MultiSignAddress[] | null;
    setList(list: MultiSignAddress[] | null): void;
}
//# sourceMappingURL=GetMultiSignAddressResponse.d.ts.map