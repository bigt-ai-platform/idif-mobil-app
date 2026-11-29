export interface SignedData {
    dataClassName?: string;
    serializedData?: string;
    signerpubkey?: Uint8Array;
    signature?: string;
    validtodate?: number;
}
export declare class SignedDataClass {
    dataClassName?: string;
    serializedData?: string;
    signerpubkey?: Uint8Array;
    signature?: string;
    validtodate?: number;
    verify(ecKey: any): boolean;
    signMessage(ecKey: any): void;
    setSerializedData(byteData: Uint8Array): void;
    encryptToMemo(userkey: any): any;
    static decryptFromMemo(userkey: any, memoInfo: any): SignedDataClass;
    toTokenKeyValues(key: any, userkey: any): any;
    signData(signkey: any, originalData: Uint8Array, dataClassname: string): void;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): SignedDataClass;
    getSignature(): string | undefined;
    setSignature(signature: string): void;
    getSerializedData(): string | undefined;
    setSerializedDataString(serializedData: string): void;
    getDataClassName(): string | undefined;
    setDataClassName(dataClassName: string): void;
    getSignerpubkey(): Uint8Array | undefined;
    setSignerpubkey(signerpubkey: Uint8Array): void;
    getValidtodate(): number | undefined;
    setValidtodate(validtodate: number): void;
}
//# sourceMappingURL=SignedData.d.ts.map