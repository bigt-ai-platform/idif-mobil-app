import { AbstractResponse } from "./AbstractResponse";
export declare class BooleanResponse extends AbstractResponse {
    private value;
    static create(value: boolean): BooleanResponse;
    getValue(): boolean | null;
    setValue(value: boolean | null): void;
}
//# sourceMappingURL=BooleanResponse.d.ts.map