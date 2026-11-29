export declare class ServerState {
    serverurl: string | null;
    status: string | null;
    chainlength: number | null;
    responseTime: number | null;
    getServerurl(): string | null;
    setServerurl(serverurl: string | null): void;
    getStatus(): string | null;
    setStatus(status: string | null): void;
    getChainlength(): number | null;
    setChainlength(chainlength: number | null): void;
    getResponseTime(): number | null;
    setResponseTime(responseTime: number | null): void;
    toString(): string;
    hashCode(): number;
    private stringHashCode;
    private numberHashCode;
    equals(obj: any): boolean;
}
//# sourceMappingURL=ServerState.d.ts.map