import { NetworkParameters } from './NetworkParameters.js';
export declare class MainNetParams extends NetworkParameters {
    private packetMagic;
    constructor();
    getP2SHHeader(): number;
    getAddressHeader(): number;
    getAcceptableAddressCodes(): number[];
    getId(): string;
    getPacketMagic(): number;
    getMaxTarget(): bigint;
    getProtocolVersionNum(version: number): number;
    getBip32HeaderPub(): number;
    getBip32HeaderPriv(): number;
    getDumpedPrivateKeyHeader(): number;
    serverSeeds(): string[];
    getDnsSeeds(): string[];
    getGenesisPub(): string;
    static get(): MainNetParams;
}
//# sourceMappingURL=MainNetParams.d.ts.map