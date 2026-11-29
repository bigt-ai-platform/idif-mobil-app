import { Sha256Hash } from './Sha256Hash';
import { SpentBlock } from './SpentBlock';
export declare class ContractEventRecord extends SpentBlock {
    private collectinghash;
    private contractTokenid;
    private targetValue;
    private targetTokenid;
    private beneficiaryAddress;
    constructor(collectinghash?: Sha256Hash, contractTokenid?: string, targetValue?: bigint, targetTokenid?: string, beneficiaryAddress?: string, validFromTimeMilli?: number, validToTimeMilli?: number, spendBlockHash?: Sha256Hash, spendTxHash?: Sha256Hash, confirmed?: boolean, time?: number, spent?: boolean, spendPending?: boolean, spendPendingTime?: number, blockHashHex?: string, hashHex?: string, index?: number, coinbase?: boolean, address?: string, fromaddress?: string, tokenId?: string, minimumsign?: number, zero?: boolean, multiSig?: boolean, scriptHex?: string, blockHash?: Sha256Hash, confirmedTimeMilli?: number, domainName?: string);
    static cloneOrderRecord(old: ContractEventRecord): ContractEventRecord;
    getTargetValue(): bigint | null;
    setTargetValue(targetValue: bigint | null): void;
    getTargetTokenid(): string | null;
    setTargetTokenid(targetTokenid: string | null): void;
    getBeneficiaryAddress(): string | null;
    setBeneficiaryAddress(beneficiaryAddress: string | null): void;
    getContractTokenid(): string | null;
    setContractTokenid(contractTokenid: string | null): void;
    getCollectinghash(): Sha256Hash | null;
    setCollectinghash(collectinghash: Sha256Hash | null): void;
    toString(): string;
}
//# sourceMappingURL=ContractEventRecord.d.ts.map