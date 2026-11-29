import { AbstractResponse } from './AbstractResponse';
import { PayMultiSign } from '../core/PayMultiSign';
export declare class PayMultiSignDetailsResponse extends AbstractResponse {
    private payMultiSign;
    static create(payMultiSign: PayMultiSign): PayMultiSignDetailsResponse;
    getPayMultiSign(): PayMultiSign | null;
    setPayMultiSign(payMultiSign: PayMultiSign | null): void;
}
//# sourceMappingURL=PayMultiSignDetailsResponse.d.ts.map