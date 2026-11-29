import { KeyBundle } from './KeyBundle';
export declare class PQAddress {
    readonly version: number;
    readonly network: number;
    readonly suite: number;
    readonly hash: Uint8Array;
    constructor(version: number, network: number, suite: number, hash: Uint8Array);
    static fromKeyBundle(network: number, suite: number, keyBundle: KeyBundle): PQAddress;
    static fromSerializedBundle(network: number, suite: number, bundleBytes: Uint8Array): PQAddress;
    matches(keyBundle: KeyBundle): boolean;
    serialize(): Uint8Array;
    static deserialize(bytes: Uint8Array): PQAddress;
    toHex(): string;
    static fromHex(hex: string): PQAddress;
}
//# sourceMappingURL=PQAddress.d.ts.map