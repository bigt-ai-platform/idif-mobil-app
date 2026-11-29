import { KeyValue } from "./KeyValue";
export declare class MemoInfo {
    static readonly MEMO = "memo";
    static readonly ENCRYPT = "SignedData";
    private kv;
    constructor(memo?: string);
    addEncryptMemo(memo: string): void;
    toByteArray(): Uint8Array;
    static parseBytes(buf: Uint8Array | null): MemoInfo | null;
    /** Parse from a String - tries hex-encoded binary first, then legacy JSON. */
    static parse(str: string | Uint8Array | null): MemoInfo | null;
    toJson(): string;
    static fromJson(jsonStr: string | null): MemoInfo | null;
    static parseToString(str: string | null): string | null;
    private static parseToStringJson;
    private static valueDisplay;
    getKv(): KeyValue[] | null;
    setKv(kv: KeyValue[] | null): void;
}
//# sourceMappingURL=MemoInfo.d.ts.map