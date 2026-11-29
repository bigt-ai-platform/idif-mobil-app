import { Coin } from './Coin';
import { Script } from '../script/Script';
import { Sha256Hash } from './Sha256Hash';
import { SpentBlock } from './SpentBlock';
/**
 * A UTXO message contains the information necessary to check a spending
 * transaction.
 */
export declare class UTXO extends SpentBlock {
    private value;
    private script;
    private hash;
    private index;
    private coinbase;
    private address;
    private fromaddress;
    private spendPending;
    private spendPendingTime;
    private tokenId;
    private minimumsign;
    private memo;
    constructor(hash?: Sha256Hash, index?: number, value?: Coin, coinbase?: boolean, script?: Script, address?: string, blockhash?: Sha256Hash, fromaddress?: string, memo?: string, tokenid?: string, spent?: boolean, confirmed?: boolean, spendPending?: boolean, minimumsign?: number, spendPendingTime?: number, time?: number, spenderBlockHash?: Sha256Hash);
    keyAsString(): string;
    getSpendPendingTime(): number;
    isZero(): boolean;
    setSpendPendingTime(spendPendingTime: number): void;
    setScriptHex(scriptHex: string): void;
    setHashHex(hashHex: string): void;
    setValue(value: Coin): void;
    setHash(hash: Sha256Hash): void;
    setIndex(index: number): void;
    setCoinbase(coinbase: boolean): void;
    setAddress(address: string): void;
    isMultiSig(): boolean;
    getTokenId(): string;
    setTokenid(tokenid: string): void;
    getTokenidBuf(): Uint8Array;
    getFromaddress(): string;
    setFromaddress(fromaddress: string): void;
    memoToString(): string;
    getValue(): Coin;
    getScript(): Script;
    setScript(script: Script): void;
    getScriptHex(): string;
    getTxHash(): Sha256Hash;
    getHashHex(): string;
    getIndex(): number;
    isCoinbase(): boolean;
    getAddress(): string;
    toStringShort(): string;
    toString(): string;
    hashCode(): number;
    equals(o: any): boolean;
    getMemo(): string;
    setMemo(memo: string): void;
    isSpendPending(): boolean;
    setSpendPending(spendPending: boolean): void;
    getMinimumsign(): number;
    setMinimumsign(minimumsign: number): void;
    static fromJSONObject(data: any): UTXO;
}
//# sourceMappingURL=UTXO.d.ts.map