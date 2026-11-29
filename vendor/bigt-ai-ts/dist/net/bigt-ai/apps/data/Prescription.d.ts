import type { Coin } from '../../core/Coin';
export interface Prescription {
    prescription?: string;
    type?: string;
    countrycode?: string;
    filename?: string;
    file?: Uint8Array;
    coins?: Coin[];
}
export declare class PrescriptionClass {
    prescription?: string;
    type?: string;
    countrycode?: string;
    filename?: string;
    file?: Uint8Array;
    coins?: any[];
    getPrescription(): string | undefined;
    setPrescription(prescription: string): void;
    getFile(): Uint8Array | undefined;
    setFile(file: Uint8Array): void;
    getFilename(): string | undefined;
    setFilename(filename: string): void;
    getCoins(): any[] | undefined;
    setCoins(coins: any[]): void;
    getType(): string | undefined;
    setType(type: string): void;
    getCountrycode(): string | undefined;
    setCountrycode(countrycode: string): void;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): PrescriptionClass;
}
//# sourceMappingURL=Prescription.d.ts.map