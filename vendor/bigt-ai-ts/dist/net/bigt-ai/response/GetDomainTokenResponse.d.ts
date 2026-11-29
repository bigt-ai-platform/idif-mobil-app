import { AbstractResponse } from './AbstractResponse';
import { Token } from '../core/Token';
export declare class GetDomainTokenResponse extends AbstractResponse {
    private domainNameToken;
    getdomainNameToken(): Token | null;
    setdomainNameToken(domainNameToken: Token | null): void;
    static createGetDomainBlockHashResponse(domainNameToken: Token): GetDomainTokenResponse;
}
//# sourceMappingURL=GetDomainTokenResponse.d.ts.map