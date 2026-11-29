import { Address } from "../core/Address";
import { Block } from "../core/Block";
import { Coin } from "../core/Coin";
import { PQKey } from "../crypto/pq/PQKey";
import { ECKey } from "../core/ECKey";
import { NetworkParameters } from "../params/NetworkParameters";
import { Token } from "../core/Token";
import { TokenInfo } from "../core/TokenInfo";
import { Transaction } from "../core/Transaction";
import { UTXO } from "../core/UTXO";
import { Sha256Hash } from "../core/Sha256Hash";
import { GetDomainTokenResponse } from "../response/GetDomainTokenResponse";
import { TokenIndexResponse } from "../response/TokenIndexResponse";
import { WalletBase } from "./WalletBase";
import { KeyChainGroup } from "./KeyChainGroup";
import { FreeStandingTransactionOutput } from "./FreeStandingTransactionOutput";
import { MemoInfo } from "../core/MemoInfo";
import { MultiSignAddress } from "../core/MultiSignAddress";
import { MultiSignBy } from "../core/MultiSignBy";
import { PermissionedAddressesResponse } from "../response/PermissionedAddressesResponse";
import { Script } from "../script/Script";
export declare class Wallet extends WalletBase {
    keyChainGroup: KeyChainGroup;
    url: string | null;
    static fromKeys(params: NetworkParameters, keys: (ECKey | PQKey)[]): Wallet;
    static fromKeys(params: NetworkParameters, key: ECKey | PQKey): Wallet;
    static fromKeysURL(params: NetworkParameters, keys: (ECKey | PQKey)[], url: string): Wallet;
    static fromKeysSingle(params: NetworkParameters, key: ECKey | PQKey, url?: string): Wallet;
    constructor(params: NetworkParameters, keyChainGroup?: KeyChainGroup, url?: string | null);
    checkSpendpending(output: UTXO): boolean;
    private pendingSpentKeys;
    private markSpentInputs;
    private isPendingSpent;
    calculateAllSpendCandidatesUTXO(aesKey: any, multisigns: boolean): Promise<UTXO[]>;
    calculateAllSpendCandidates(aesKey: any, multisigns: boolean): Promise<FreeStandingTransactionOutput[]>;
    filterTokenid(tokenid: Uint8Array, l: FreeStandingTransactionOutput[]): FreeStandingTransactionOutput[];
    private sumOutputValues;
    private sumOutputs;
    checkTokenId(tokenid: string): Promise<Token>;
    saveToken(tokenInfo: TokenInfo, basecoin: Coin, ownerKey: PQKey, aesKey: any, pubKeyTo?: Uint8Array, memoInfo?: MemoInfo): Promise<Block>;
    signToken(tokenid: string, signkey: PQKey, aesKey: any): Promise<Block>;
    multiSign(tokenid: string, outKey: PQKey, aesKey: any): Promise<Block | null>;
    checkMultiSignBy(multiSignBies: MultiSignBy[], tx: Transaction): Promise<boolean>;
    pay(aesKey: any, toAddress: string, coin: Coin, memoInfo?: MemoInfo): Promise<Transaction | null>;
    pay(aesKey: any, destination: ECKey | PQKey, amount: Coin, memo: MemoInfo | string): Promise<Transaction[]>;
    payToList(aesKey: any, giveMoneyResult: Map<string, bigint>, tokenid: Uint8Array, memo?: string): Promise<Transaction | null>;
    payMoneyToECKeyList(aesKey: any, giveMoneyResult: Map<string, bigint>, tokenid: Uint8Array, memo: string, coinList: FreeStandingTransactionOutput[]): Promise<Transaction | null>;
    private payToListInternal;
    private payToListTransaction;
    payFromList(aesKey: any, destination: string, amount: Coin, memo: MemoInfo): Promise<Transaction[]>;
    payFromListWithCandidates(aesKey: any, destination: string, amount: Coin, memo: MemoInfo, coinList: FreeStandingTransactionOutput[]): Promise<Transaction[]>;
    private payFromListSplit;
    private payFromListNoSplitTransaction;
    /**
     * Creates a single transaction paying {@code amount} to the given key (EC or
     * PQ) from the wallet's spend candidates.
     */
    payToKey(aesKey: any, destination: ECKey | PQKey, amount: Coin, memo: MemoInfo | string, coinList?: FreeStandingTransactionOutput[]): Promise<Transaction>;
    payToScript(aesKey: any, amount: Coin, memo: MemoInfo | null, script: Script): Promise<Transaction>;
    feeTransactionOnly(aesKey: any): Promise<Transaction>;
    feeTransaction(aesKey: any, coinList?: FreeStandingTransactionOutput[]): Promise<Transaction>;
    payPartsToOne(aesKey: any, destination: string, tokenid: Uint8Array, memo: string, low?: bigint): Promise<Transaction | null>;
    totalAmount(price: bigint, amount: bigint, tokenDecimal: number, allowRemainder: boolean): bigint;
    buyOrder(aesKey: any, tokenId: string, buyPrice: bigint, targetValue: bigint, validToTime: number | null, validFromTime: number | null, orderBaseToken: string, allowRemainder: boolean): Promise<Transaction>;
    buyOrderDo(aesKey: any, targetToken: Token, buyPrice: bigint, targetValue: bigint, validToTime: number | null, validFromTime: number | null, orderBaseToken: string, allowRemainder: boolean): Promise<Transaction>;
    sellOrder(aesKey: any, offerTokenId: string, sellPrice: bigint, offerValue: bigint, validToTime: number | null, validFromTime: number | null, orderBaseToken: string, allowRemainder: boolean): Promise<Transaction>;
    sellOrderDo(aesKey: any, t: Token, sellPrice: bigint, offerValue: bigint, validToTime: number | null, validFromTime: number | null, orderBaseToken: string, allowRemainder: boolean): Promise<Transaction>;
    cancelOrder(orderblockhash: Sha256Hash, aesKey: any, address: string): Promise<Transaction>;
    contractEventCancel(eventblockhash: Sha256Hash, aesKey: any, address: string): Promise<Transaction>;
    payContract(aesKey: any, tokenId: string, payAmount: bigint, validToTime: number | null, validFromTime: number | null, contractTokenid: string, offerSystem?: string): Promise<Transaction>;
    /**
     * Contract event that burns a fixed amount of EACH listed token (the
     * prediction market's create/merge burn two share tokens in one block).
     * burnAmounts: tokenid -> amount; every amount is consumed as inputs with
     * change returned per token. offerValue/offerTokenid carry a representative
     * single amount for the ContractEventRecord (engine state is recomputed
     * from the actual burns).
     */
    payContractMulti(aesKey: any, burnAmounts: Map<string, bigint>, offerTokenid: string, offerValue: bigint, validToTime: number | null, validFromTime: number | null, contractTokenid: string, offerSystem?: string): Promise<Transaction>;
    submitTransaction(tx: Transaction): Promise<void>;
    payTransaction(txs: Transaction[]): Transaction | null;
    retryBlocks(oldBlock: Block): Transaction | null;
    retryBlock(hashHex: string): Promise<Transaction | null>;
    rePayBlock(aesKey: any, hashHex: string): Promise<Transaction | null>;
    paySubtangle(aesKey: any, outputStr: string, connectKey: ECKey | PQKey, toAddressInSubtangle: Address, coin: Coin, address: Address): Promise<Transaction>;
    getECKey(aesKey: any, address: string | null): Promise<ECKey | PQKey>;
    saveUserdata(userKey: PQKey, transaction: Transaction, encrypt: boolean, aesKey: any): Promise<Transaction>;
    getUserSettingDataInfo(userKey: PQKey, encrypt: boolean): Promise<any>;
    publishDomainName(ownerKey: PQKey, tokenid: string, tokenname: string, aesKey: any, description: string): Promise<void>;
    publishDomainNameMulti(signKeys: PQKey[], ownerKey: PQKey, tokenid: string, tokenname: string, aesKey: any, description: string): Promise<void>;
    private publishDomainNameInternal;
    createToken(key: PQKey, domainname: string, increment: boolean, token: Token, addresses: MultiSignAddress[], pubkeyTo: Uint8Array, memoInfo: MemoInfo): Promise<Block>;
    getBlock(hashHex: string): Promise<Block>;
    getTip(): Promise<Block>;
    getLastPrice(tokenid: string, basetoken: string): Promise<number>;
    getOrderPriceShift(orderBaseTokens: string): number;
    getDomainNameBlockHash(domainname: string): Promise<GetDomainTokenResponse>;
    getDomainNameBlockHash2(domainname: string, token: string): Promise<GetDomainTokenResponse>;
    getPrevTokenMultiSignAddressList(token: Token): Promise<PermissionedAddressesResponse>;
    getServerCalTokenIndex(tokenid: string): Promise<TokenIndexResponse>;
    private setRandomNonce;
    solveAndPost(block: Block): Promise<Block>;
    adjustSolveAndSign(block: Block): Promise<Block>;
    private checkBlockPrototype;
    calc(m: number, factor: number, d: number): number;
    chopped<T>(list: T[], L: number): T[][];
    freshReceiveKey(): PQKey;
    currentReceiveAddress(): Address;
    freshReceiveAddress(): Address;
    getBalance(aesKey: any, tokenid?: Uint8Array): Promise<Coin>;
    getWalletInfo(aesKey: any): Promise<any>;
    searchToken(tokenname?: string): Promise<{
        tokenList: Token[];
        amountMap: Map<string, string> | null;
    }>;
    getTransactionHistory(aesKey: any): Promise<Transaction[]>;
    getUnspentOutputsForAddress(aesKey: any, address: string): Promise<UTXO[]>;
    payToListCandidates(aesKey: any, giveMoneyResult: Map<string, bigint>, tokenid: Uint8Array, memo: string): Promise<Transaction | null>;
    createTransaction(aesKey: any, destination: string, amount: Coin, memo: MemoInfo): Promise<Transaction>;
    createTransactionWithCandidates(aesKey: any, candidates: FreeStandingTransactionOutput[], destination: string, amount: Coin, memo: string): Promise<Transaction>;
    private logInsufficientMoney;
    private logOutputDetails;
    private logWalletKeys;
}
//# sourceMappingURL=Wallet.d.ts.map