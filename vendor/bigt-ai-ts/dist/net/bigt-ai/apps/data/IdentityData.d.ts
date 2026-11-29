import type { IdentityCore } from './IdentityCore';
export interface IdentityData {
    code?: string;
    identificationnumber?: string;
    signatureofholder?: Uint8Array;
    photo?: Uint8Array;
    machinereadable?: Uint8Array;
    identityCoreEn?: IdentityCore;
    identityCore?: IdentityCore;
}
export declare class IdentityDataClass {
    code?: string;
    identificationnumber?: string;
    signatureofholder?: Uint8Array;
    photo?: Uint8Array;
    machinereadable?: Uint8Array;
    identityCoreEn?: any;
    identityCore?: any;
    getCode(): string | undefined;
    setCode(code: string): void;
    getIdentificationnumber(): string | undefined;
    setIdentificationnumber(identificationnumber: string): void;
    getSignatureofholder(): Uint8Array | undefined;
    setSignatureofholder(signatureofholder: Uint8Array): void;
    getPhoto(): Uint8Array | undefined;
    setPhoto(photo: Uint8Array): void;
    getMachinereadable(): Uint8Array | undefined;
    setMachinereadable(machinereadable: Uint8Array): void;
    getIdentityCoreEn(): any;
    setIdentityCoreEn(identityCoreEn: any): void;
    getIdentityCore(): any;
    setIdentityCore(identityCore: any): void;
    uniqueNameIdentity(): string;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): IdentityDataClass;
}
//# sourceMappingURL=IdentityData.d.ts.map