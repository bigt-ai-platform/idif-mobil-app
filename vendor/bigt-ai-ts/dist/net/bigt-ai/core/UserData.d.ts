import { Sha256Hash } from './Sha256Hash';
export declare class UserData {
    private blockhash;
    private dataclassname;
    private pubKey;
    private data;
    private blocktype;
    getBlocktype(): number;
    setBlocktype(blocktype: number): void;
    getBlockhash(): Sha256Hash | null;
    setBlockhash(blockhash: Sha256Hash | null): void;
    getDataclassname(): string | null;
    setDataclassname(dataclassname: string | null): void;
    getPubKey(): string | null;
    setPubKey(pubKey: string | null): void;
    getData(): Uint8Array | null;
    setData(data: Uint8Array | null): void;
}
//# sourceMappingURL=UserData.d.ts.map