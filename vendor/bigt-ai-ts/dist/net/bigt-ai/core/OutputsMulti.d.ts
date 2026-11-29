import { Sha256Hash } from './Sha256Hash';
export declare class OutputsMulti {
    private hash;
    private toAddress;
    private outputIndex;
    constructor(hash?: Sha256Hash, toAddress?: string, outputIndex?: number);
    getHash(): Sha256Hash | null;
    setHash(hash: Sha256Hash | null): void;
    getToAddress(): string | null;
    setToAddress(toAddress: string | null): void;
    getOutputIndex(): number;
    setOutputIndex(outputIndex: number): void;
}
//# sourceMappingURL=OutputsMulti.d.ts.map