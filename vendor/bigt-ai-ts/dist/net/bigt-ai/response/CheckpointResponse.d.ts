import { AbstractResponse } from './AbstractResponse';
import { Sha256Hash } from '../core/Sha256Hash';
import { TokensumsMap } from '../core/TokensumsMap';
export declare class CheckpointResponse extends AbstractResponse {
    private tokensumsMapHash;
    static create(tokensumsMap: TokensumsMap): CheckpointResponse;
    getTokensumsMapHash(): Sha256Hash | null;
    setTokensumsMapHash(tokensumsMapHash: Sha256Hash | null): void;
}
//# sourceMappingURL=CheckpointResponse.d.ts.map