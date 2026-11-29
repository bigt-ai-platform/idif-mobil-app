/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { ChildMessage } from './ChildMessage';
import { Sha256Hash } from './Sha256Hash';
import { NetworkParameters } from '../params/NetworkParameters';
import { PQKey } from '../crypto/pq/PQKey';
import { ECKey } from './ECKey';
import { KeyBag } from '../wallet/KeyBag';
import { Transaction } from './Transaction';
import { TransactionOutput } from './TransactionOutput';
import { RedeemData } from '../wallet/RedeemData';
/**
 * <p>
 * This message is a reference or pointer to an output of a different
 * transaction.
 * </p>
 *
 * <p>
 * Instances of this class are not safe for use by multiple threads.
 * </p>
 */
export declare class TransactionOutPoint extends ChildMessage {
    static readonly MESSAGE_LENGTH: number;
    /** Hash of the block to which we refer. */
    private blockHash;
    /** Hash of the transaction to which we refer. */
    private txHash;
    /** Which output of that transaction we are talking about. */
    private index;
    fromTx: Transaction | null;
    connectedOutput: TransactionOutput | null;
    constructor(params: NetworkParameters);
    static fromTx4(params: NetworkParameters, index: number, blockHash: Sha256Hash | null, fromTx: Transaction | null): TransactionOutPoint;
    static fromTransactionOutPoint4(params: NetworkParameters, index: number, blockHash: Sha256Hash, transactionHash: Sha256Hash): TransactionOutPoint;
    static fromOutput3(params: NetworkParameters, blockHash: Sha256Hash | null, connectedOutput: TransactionOutput): TransactionOutPoint;
    /**
     * Deserializes the message. This is usually part of a transaction message.
     *
     * @param params     NetworkParameters object.
     * @param offset     The location of the first payload byte within the array.
     * @param serializer the serializer to use for this message.
     * @throws ProtocolException
     */
    static fromTransactionOutPoint5(params: NetworkParameters, payload: Uint8Array, offset: number, parent: any, serializer: any): TransactionOutPoint;
    protected parse(): void;
    bitcoinSerializeToStream(stream: any): void;
    /**
     * An outpoint is a part of a transaction input that points to the output of
     * another transaction. If we have both sides in memory, and they have been
     * linked together, this returns a pointer to the connected output, or null if
     * there is no such connection.
     */
    getConnectedOutput(): TransactionOutput | null;
    /**
     * Returns the pubkey script from the connected output.
     *
     * @throws java.lang.NullPointerException if there is no connected output.
     */
    getConnectedPubKeyScript(): Uint8Array;
    /**
     * Returns the key identified in the connected output, for either
     * pay-to-address scripts or pay-to-key scripts. For P2SH scripts you can use
     * {@link #getConnectedRedeemData(net.bigt-ai.wallet.KeyBag)} and then get the
     * key from RedeemData. If the script form cannot be understood, throws
     * ScriptException.
     *
     * @return a key or null if the connected key cannot be found in the wallet.
     */
    getConnectedKey(keyBag: KeyBag): Promise<ECKey | PQKey | null>;
    private getConnectedKeyFromMultiSig;
    /**
     * Returns the RedeemData identified in the connected output, for either
     * pay-to-address scripts, pay-to-key or P2SH scripts. If the script forms
     * cannot be understood, throws ScriptException.
     *
     * @return a RedeemData or null if the connected data cannot be found in the
     *         wallet.
     */
    getConnectedRedeemData(keyBag: KeyBag): Promise<RedeemData | null>;
    toString(): string;
    /**
     * Returns the hash of the outpoint.
     */
    getHash(): Sha256Hash;
    getTxHash(): Sha256Hash;
    getBlockHash(): Sha256Hash;
    getIndex(): number;
    setBlockHash(blockHash: Sha256Hash): void;
    setTxHash(txHash: Sha256Hash): void;
    setIndex(index: number): void;
    setConnectedOutput(connectedOutput: TransactionOutput | null): void;
    /**
     * Coinbase transactions have special outPoints with hashes of zero. If this is
     * such an outPoint, returns true.
     */
    isCoinBase(): boolean;
    equals(o: any): boolean;
    hashCode(): number;
    /**
     * Creates a copy of this TransactionOutPoint.
     */
    copy(): TransactionOutPoint;
}
//# sourceMappingURL=TransactionOutPoint.d.ts.map