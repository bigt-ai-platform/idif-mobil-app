import { DataClass } from './DataClass';
import { Tokensums } from './Tokensums';
import { Sha256Hash } from './Sha256Hash';
export declare class TokensumsMap extends DataClass {
    private tokensumsMap;
    constructor();
    hash(): Sha256Hash;
    toByteArray(): Uint8Array;
    getTokensumsMap(): Map<string, Tokensums>;
    setTokensumsMap(tokensumsMap: Map<string, Tokensums>): void;
}
//# sourceMappingURL=TokensumsMap.d.ts.map