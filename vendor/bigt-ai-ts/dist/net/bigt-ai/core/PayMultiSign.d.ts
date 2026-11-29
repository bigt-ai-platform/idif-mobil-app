export declare class PayMultiSign {
    private orderid;
    private tokenid;
    private toaddress;
    private blockhashHex;
    private blockhash;
    private amount;
    private minsignnumber;
    private pubKeyHex;
    private outputHashHex;
    private outputindex;
    private sign;
    private signcount;
    getOutputHashHex(): string | null;
    setOutputHashHex(outputHashHex: string | null): void;
    getPubKeyHex(): string | null;
    setPubKeyHex(pubKeyHex: string | null): void;
    getOrderid(): string | null;
    setOrderid(orderid: string | null): void;
    getTokenid(): string | null;
    setTokenid(tokenid: string | null): void;
    getToaddress(): string | null;
    setToaddress(toaddress: string | null): void;
    getAmount(): bigint | null;
    setAmount(amount: bigint | null): void;
    getMinsignnumber(): number;
    setMinsignnumber(minsignnumber: number): void;
    getBlockhashHex(): string | null;
    setBlockhashHex(blockhashHex: string | null): void;
    getBlockhash(): Uint8Array | null;
    setBlockhash(blockhash: Uint8Array | null): void;
    getOutputindex(): number;
    setOutputindex(outputindex: number): void;
    getSign(): number;
    setSign(sign: number): void;
    getSigncount(): number;
    setSigncount(signcount: number): void;
}
//# sourceMappingURL=PayMultiSign.d.ts.map