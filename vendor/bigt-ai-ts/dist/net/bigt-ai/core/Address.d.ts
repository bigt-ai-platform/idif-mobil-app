import { NetworkParameters } from '../params/NetworkParameters';
export declare class Address {
    private readonly params;
    private readonly version;
    private readonly hash160;
    static fromKey(params: NetworkParameters, key: {
        getPubKeyHash(): Uint8Array;
    }): Address;
    constructor(params: NetworkParameters, version: number, hash160: Uint8Array);
    static fromP2SHHash(params: NetworkParameters, hash160: Uint8Array): Address;
    static fromP2PKH(params: NetworkParameters, hash160: Uint8Array): Address;
    getVersion(): number;
    getHash160(): Uint8Array;
    isP2SHAddress(): boolean;
    static fromBase58(params: NetworkParameters, base58: string): Address;
    toBase58(): string;
    private static isAcceptableVersion;
    toString(): string;
    equals(other: Address): boolean;
    compareTo(other: Address): number;
    static fromP2PKHScript(params: NetworkParameters, script: Uint8Array): Address | null;
}
//# sourceMappingURL=Address.d.ts.map