import { AbstractResponse } from './AbstractResponse';
export declare class ExceptionResponse extends AbstractResponse {
    private exception;
    static create(exception: string): ExceptionResponse;
    getException(): string | null;
}
//# sourceMappingURL=ExceptionResponse.d.ts.map