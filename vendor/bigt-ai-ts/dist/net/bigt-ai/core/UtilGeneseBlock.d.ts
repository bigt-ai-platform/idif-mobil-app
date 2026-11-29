import { Block } from './Block';
import { Transaction } from './Transaction';
import { NetworkParameters } from '../params/NetworkParameters';
export declare class UtilGeneseBlock {
    static readonly GENESIS_CSV_PROPERTY = "bigt-ai.genesis.csv";
    static readonly GENESIS_CSV_ENV = "BIGT_AI_GENESIS_CSV";
    static add(params: NetworkParameters, amount: bigint, account: string, coinbase: Transaction): void;
    static createGenesis(params: NetworkParameters): Block;
    static createGenesis(params: NetworkParameters, distribution: GenesisOutput[]): Block;
    static createGenesisFromList(params: NetworkParameters, distribution: GenesisOutput[] | null): Block;
    private static addOutput;
    static loadGenesisOutputsFromCsv(path: string): GenesisOutput[];
}
export declare class GenesisOutput {
    readonly amount: bigint;
    readonly address: string | null;
    readonly pubkeyHex: string | null;
    constructor(amount: bigint, address: string | null, pubkeyHex: string | null);
    static toAddress(amount: bigint, base58Address: string): GenesisOutput;
    static toPubkey(amount: bigint, pubkeyHex: string): GenesisOutput;
}
//# sourceMappingURL=UtilGeneseBlock.d.ts.map