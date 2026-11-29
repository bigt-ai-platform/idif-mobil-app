import { Sha256Hash } from './Sha256Hash';
import { DataInputStream } from '../utils/DataInputStream';
export declare class MultiSignAddress {
    private blockhash;
    private tokenid;
    private address;
    private pubKeyHex;
    private posIndex;
    private tokenHolder;
    getPosIndex(): number;
    setPosIndex(posIndex: number): void;
    getPubKeyHex(): string | null;
    setPubKeyHex(pubKeyHex: string | null): void;
    getTokenid(): string | null;
    setTokenid(tokenid: string | null): void;
    getAddress(): string | null;
    setAddress(address: string | null): void;
    getBlockhash(): Sha256Hash | null;
    setBlockhash(blockhash: Sha256Hash | null): void;
    getTokenHolder(): number;
    setTokenHolder(tokenHolder: number): void;
    constructor(tokenid?: string, address?: string, pubKeyHex?: string, tokenHolder?: number);
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): MultiSignAddress;
    static parseDIS(dis: DataInputStream): MultiSignAddress;
    toString(): string;
}
//# sourceMappingURL=MultiSignAddress.d.ts.map