import { AbstractResponse } from './AbstractResponse';
export declare class GetStringResponse extends AbstractResponse {
    private text;
    static create(text: string): GetStringResponse;
    getText(): string | null;
    setText(text: string | null): void;
}
//# sourceMappingURL=GetStringResponse.d.ts.map