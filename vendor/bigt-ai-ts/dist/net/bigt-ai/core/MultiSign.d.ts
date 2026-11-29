export declare class MultiSign {
    private id;
    private tokenid;
    private tokenindex;
    blockhashHex: string | null;
    private address;
    private sign;
    getBlockhashHex(): string;
    setBlockhashHex(blockhashHex: string | null): void;
    getBlockbytes(): Uint8Array | null;
    setBlockbytes(blockbytes: Uint8Array | null): void;
    getSign(): number;
    setSign(sign: number): void;
    getId(): string | null;
    setId(id: string | null): void;
    getTokenid(): string | null;
    setTokenid(tokenid: string | null): void;
    getTokenindex(): number;
    setTokenindex(tokenindex: number): void;
    getAddress(): string | null;
    setAddress(address: string | null): void;
    toString(): string;
}
//# sourceMappingURL=MultiSign.d.ts.map