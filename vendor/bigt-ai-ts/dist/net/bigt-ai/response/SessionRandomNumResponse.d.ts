import { AbstractResponse } from './AbstractResponse';
export declare class SessionRandomNumResponse extends AbstractResponse {
    private verifyHex;
    static create(verifyHex: string): SessionRandomNumResponse;
    getVerifyHex(): string | null;
    setVerifyHex(verifyHex: string | null): void;
}
//# sourceMappingURL=SessionRandomNumResponse.d.ts.map