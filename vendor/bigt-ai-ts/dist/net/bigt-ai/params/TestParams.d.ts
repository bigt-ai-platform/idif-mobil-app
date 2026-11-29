import { NetworkParameters } from './NetworkParameters.js';
export declare class TestParams extends NetworkParameters {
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
    static get(): TestParams;
}
//# sourceMappingURL=TestParams.d.ts.map