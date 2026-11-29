export declare abstract class AbstractResponse {
    errorcode: number | null;
    message: string | null;
    duration: number | null;
    getMessage(): string | null;
    setMessage(message: string | null): void;
    getErrorcode(): number | null;
    setErrorcode(errorcode: number | null): void;
    static createEmptyResponse(): AbstractResponse;
    getDuration(): number;
    setDuration(duration: number | null): void;
}
//# sourceMappingURL=AbstractResponse.d.ts.map