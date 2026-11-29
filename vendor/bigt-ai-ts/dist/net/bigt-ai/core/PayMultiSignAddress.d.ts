export declare class PayMultiSignAddress {
    private orderid;
    private pubKey;
    private sign;
    private signInputData;
    private signIndex;
    getSignIndex(): number;
    setSignIndex(signIndex: number): void;
    getSignInputDataHex(): string;
    getSignInputData(): Uint8Array | null;
    setSignInputData(signInputData: Uint8Array | null): void;
    getOrderid(): string | null;
    setOrderid(orderid: string | null): void;
    getPubKey(): string | null;
    setPubKey(pubKey: string | null): void;
    getSign(): number;
    setSign(sign: number): void;
}
//# sourceMappingURL=PayMultiSignAddress.d.ts.map