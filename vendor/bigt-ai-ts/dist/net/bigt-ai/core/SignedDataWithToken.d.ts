import { SignedDataClass } from '../apps/data/SignedData';
import { Token } from '../core/Token';
export interface SignedDataWithToken {
    signedData: SignedDataClass;
    token: Token;
}
export declare class SignedDataWithTokenImpl implements SignedDataWithToken {
    signedData: SignedDataClass;
    token: Token;
    constructor(signedData: SignedDataClass, token: Token);
}
//# sourceMappingURL=SignedDataWithToken.d.ts.map