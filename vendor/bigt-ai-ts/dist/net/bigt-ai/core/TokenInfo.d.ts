import { Token } from './Token';
import { MultiSignAddress } from './MultiSignAddress';
export declare class TokenInfo {
    private token;
    private multiSignAddresses;
    constructor();
    toByteArray(): Uint8Array;
    parse(buf: Uint8Array): TokenInfo;
    parseChecked(buf: Uint8Array): TokenInfo;
    getToken(): Token | null;
    setToken(token: Token | null): void;
    getMultiSignAddresses(): MultiSignAddress[];
    setMultiSignAddresses(multiSignAddresses: MultiSignAddress[]): void;
    toString(): string;
}
//# sourceMappingURL=TokenInfo.d.ts.map