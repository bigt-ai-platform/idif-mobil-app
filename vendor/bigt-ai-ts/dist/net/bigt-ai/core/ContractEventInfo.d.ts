import { DataClass } from './DataClass';
import { DataInputStream } from '../utils/DataInputStream';
export declare class ContractEventInfo extends DataClass {
    private beneficiaryAddress;
    private offerValue;
    private offerTokenid;
    private contractTokenid;
    private offerSystem;
    constructor(contractTokenid?: string, offerValue?: any, offerTokenid?: string, beneficiaryAddress?: string, validToTimeMilli?: number, validFromTimeMilli?: number, offerSystem?: string);
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): ContractEventInfo;
    parseChecked(buf: Uint8Array): ContractEventInfo;
    getBeneficiaryAddress(): string | null;
    setBeneficiaryAddress(beneficiaryAddress: string | null): void;
    getOfferValue(): bigint | null;
    setOfferValue(offerValue: bigint | null): void;
    getOfferTokenid(): string | null;
    setOfferTokenid(offerTokenid: string | null): void;
    getContractTokenid(): string | null;
    setContractTokenid(contractTokenid: string | null): void;
    getOfferSystem(): string | null;
    setOfferSystem(offerSystem: string | null): void;
    toString(): string;
}
//# sourceMappingURL=ContractEventInfo.d.ts.map