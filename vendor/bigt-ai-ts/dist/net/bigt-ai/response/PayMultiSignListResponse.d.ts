import { AbstractResponse } from './AbstractResponse';
import { PayMultiSignExt } from '../core/PayMultiSignExt';
export declare class PayMultiSignListResponse extends AbstractResponse {
    private payMultiSigns;
    static create(payMultiSigns: PayMultiSignExt[]): PayMultiSignListResponse;
    getPayMultiSigns(): PayMultiSignExt[] | null;
}
//# sourceMappingURL=PayMultiSignListResponse.d.ts.map