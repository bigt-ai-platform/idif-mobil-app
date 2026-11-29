import { AbstractResponse } from './AbstractResponse';
import { PayMultiSignAddress } from '../core/PayMultiSignAddress';
export declare class PayMultiSignAddressListResponse extends AbstractResponse {
    private payMultiSignAddresses;
    static create(payMultiSignAddresses: PayMultiSignAddress[]): PayMultiSignAddressListResponse;
    getPayMultiSignAddresses(): PayMultiSignAddress[] | null;
    setPayMultiSignAddresses(payMultiSignAddresses: PayMultiSignAddress[] | null): void;
}
//# sourceMappingURL=PayMultiSignAddressListResponse.d.ts.map