import { AbstractResponse } from './AbstractResponse';
export declare class LongResponse extends AbstractResponse {
    private value;
    static create(value: number): LongResponse;
    getValue(): number | null;
    setValue(value: number | null): void;
}
//# sourceMappingURL=LongResponse.d.ts.map