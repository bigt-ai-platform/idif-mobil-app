import { PQKey } from '../crypto/pq/PQKey';
export declare class PermissionDomainname {
    private pubKeyHex;
    private priKeyHex;
    constructor(pubKeyHex?: string, priKeyHex?: string);
    getPubKeyHex(): string | null;
    setPubKeyHex(pubKeyHex: string | null): void;
    getPriKeyHex(): string | null;
    setPriKeyHex(priKeyHex: string | null): void;
    getPriKeyBuf(): Uint8Array;
    getPubKeyBuf(): Uint8Array;
    getOutKey(): PQKey;
}
//# sourceMappingURL=PermissionDomainname.d.ts.map