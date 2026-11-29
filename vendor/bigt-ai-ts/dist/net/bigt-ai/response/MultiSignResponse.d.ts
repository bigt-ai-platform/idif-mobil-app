import { AbstractResponse } from './AbstractResponse';
import { MultiSign } from '../core/MultiSign';
export declare class MultiSignResponse extends AbstractResponse {
    multiSigns: MultiSign[] | null;
    signCount: number;
    getMultiSigns(): MultiSign[] | null;
    setMultiSigns(multiSigns: MultiSign[] | null): void;
    static createMultiSignResponse(multiSigns: MultiSign[]): MultiSignResponse;
    static createMultiSignResponse(signCount: number): MultiSignResponse;
    getSignCount(): number;
    setSignCount(signCount: number): void;
}
//# sourceMappingURL=MultiSignResponse.d.ts.map