/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { ChildMessage } from './ChildMessage';
import { TransactionOutPoint } from './TransactionOutPoint';
import type { Script } from '../script/Script';
import { NetworkParameters } from '../params/NetworkParameters';
import { Address } from './Address';
import { KeyBag } from '../wallet/KeyBag';
import { RedeemData } from '../wallet/RedeemData';
import { Coin } from './Coin';
import { Sha256Hash } from './Sha256Hash';
import { Transaction } from './Transaction';
import { TransactionOutput } from './TransactionOutput';
/**
 * <p>
 * A transfer of coins from one address to another creates a transaction in
 * which the outputs can be claimed by the recipient in the input of another
 * transaction. You can imagine a transaction as being a module which is wired
 * up to others, the inputs of one have to be wired to the outputs of another.
 * The exceptions are coinbase transactions, which create new coins.
 * </p>
 *
 * <p>
 * Instances of this class are not safe for use by multiple threads.
 * </p>
 */
export declare class TransactionInput extends ChildMessage {
    /** Magic sequence number that indicates there is no sequence number. */
    static readonly NO_SEQUENCE: number;
    private static readonly EMPTY_ARRAY;
    private static readonly UNCONNECTED;
    private sequence;
    private outpoint;
    private scriptBytes;
    private scriptSig;
    protected value: Coin | null;
    static fromCoinBase(params: NetworkParameters, parentTransaction: Transaction, output: TransactionOutput): TransactionInput;
    static fromScriptBytes(params: NetworkParameters, parentTransaction: Transaction, scriptBytes: Uint8Array): TransactionInput;
    /**
     * Deserializes an input message. This is usually part of a transaction message.
     *
     * @param params     NetworkParameters object.
     * @param payload    Bitcoin protocol formatted byte array containing message
     *                   content.
     * @param offset     The location of the first payload byte within the array.
     * @param serializer the serializer to use for this message.
     * @throws ProtocolException
     */
    static fromTransactionInput5(params: NetworkParameters, parentTransaction: Transaction, payload: Uint8Array, offset: number, serializer: any): TransactionInput;
    /**
     * Creates an UNSIGNED input that links to the given output
     */
    static fromTransactionInput4(params: NetworkParameters, parentTransaction: Transaction, output: TransactionOutput, blockHash: Sha256Hash): TransactionInput;
    constructor(params: NetworkParameters);
    protected parse(): void;
    /**
     * Coinbase transactions have special inputs with hashes of zero. If this is
     * such an input, returns true.
     */
    isCoinBase(): boolean;
    /**
     * Returns the script that is fed to the referenced output (scriptPubKey) script
     * in order to satisfy it: usually contains signatures and maybe keys, but can
     * contain arbitrary data if the output script accepts it.
     */
    getScriptSig(): Script;
    protected bitcoinSerializeToStream(stream: any): void;
    /**
     * Sequence numbers allow participants in a multi-party transaction signing
     * protocol to create new versions of the transaction independently of each
     * other. Newer versions of a transaction can replace an existing version that's
     * in nodes memory pools if the existing version is time locked. See the
     * Contracts page on the Bitcoin wiki for examples of how you can use this
     * feature to build contract protocols.
     */
    getSequenceNumber(): number;
    /**
     * Sequence numbers allow participants in a multi-party transaction signing
     * protocol to create new versions of the transaction independently of each
     * other. Newer versions of a transaction can replace an existing version that's
     * in nodes memory pools if the existing version is time locked. See the
     * Contracts page on the Bitcoin wiki for examples of how you can use this
     * feature to build contract protocols.
     */
    setSequenceNumber(sequence: number): void;
    /**
     * @return The previous output transaction reference, as an OutPoint structure.
     *         This contains the data needed to connect to the output of the
     *         transaction we're gathering coins from.
     */
    getOutpoint(): TransactionOutPoint;
    /**
     * The "script bytes" might not actually be a script. In coinbase transactions
     * where new coins are minted there is no input transaction, so instead the
     * scriptBytes contains some extra stuff (like a rollover nonce) that we don't
     * care about much. The bytes are turned into a Script object (cached below) on
     * demand via a getter.
     *
     * @return the scriptBytes
     */
    getScriptBytes(): Uint8Array;
    /** Clear input scripts, e.g. in preparation for signing. */
    clearScriptBytes(): void;
    /**
     * @param scriptBytes the scriptBytes to set
     */
    setScriptBytes(scriptBytes: Uint8Array): void;
    setOutpoint(outpoint: TransactionOutPoint): void;
    /**
     * Sets the scriptSig (convenience wrapper used by signers).
     */
    setScriptSig(script: Script): void;
    /**
     * Factory alias used by older codepaths. Mirrors Java overloads.
     */
    static fromOutpoint4(params: NetworkParameters, parentTransaction: Transaction, payload: Uint8Array, outpoint: TransactionOutPoint, value?: Coin | null): TransactionInput;
    static fromOutpoint5(params: NetworkParameters, parentTransaction: Transaction, payload: Uint8Array, outpoint: TransactionOutPoint, value?: Coin | null): TransactionInput;
    /**
     * Convenience method that returns the from address of this input by parsing the
     * scriptSig. The concept of a "from address" is not well defined in Bitcoin and
     * you should not assume that senders of a transaction can actually receive
     * coins on the same address they used to sign (e.g. this is not true for shared
     * wallets).
     *
     * @return The address that originally owned the output this input is spending.
     * @throws ScriptException if the input is a coinbase input or if the scriptSig is invalid
     */
    getFromAddress(): Address;
    /**
     * @return The Transaction that owns this input.
     */
    getParentTransaction(): Transaction | null;
    /**
     * @return Value of the output connected to this input, if known. Null if
     *         unknown.
     */
    getValue(): Coin | null;
    /**
     * Alias for getOutpoint().getConnectedRedeemData(keyBag)
     *
     * @see TransactionOutPoint#getConnectedRedeemData(net.bigt-ai.wallet.KeyBag)
     */
    getConnectedRedeemData(keyBag: KeyBag): Promise<RedeemData | null>;
    static ConnectMode: {
        readonly DISCONNECT_ON_CONFLICT: "DISCONNECT_ON_CONFLICT";
        readonly ABORT_ON_CONFLICT: "ABORT_ON_CONFLICT";
    };
    /**
     * @return true if this transaction's sequence number is set (ie it may be a
     *         part of a time-locked transaction)
     */
    hasSequence(): boolean;
    /**
     * Returns whether this input will cause a transaction to opt into the
     * <a href="https://github.com/bitcoin/bips/blob/master/bip-0125.mediawiki">full
     * replace-by-fee </a> semantics.
     */
    isOptInFullRBF(): boolean;
    /**
     * For a connected transaction, runs the script against the connected pubkey and
     * verifies they are correct.
     *
     * @throws ScriptException       if the script did not verify.
     * @throws VerificationException If the outpoint doesn't match the given output.
     */
    verify(): void;
    /**
     * Verifies that this input can spend the given output. Note that this input
     * must be a part of a transaction. Also note that the consistency of the
     * outpoint will be checked, even if this input has not been connected.
     *
     * @param output the output that this input is supposed to spend.
     * @throws ScriptException       If the script doesn't verify.
     * @throws VerificationException If the outpoint doesn't match the given output.
     */
    verifyOutput(output: TransactionOutput): void;
    /**
     * Returns the connected output, assuming the input was connected with
     * {@link TransactionInput#connect(TransactionOutput)} or variants at some
     * point. If it wasn't connected, then this method returns null.
     */
    getConnectedOutput(): TransactionOutput | null;
    /**
     * Returns the connected transaction, assuming the input was connected with
     * {@link TransactionInput#connect(TransactionOutput)} or variants at some
     * point. If it wasn't connected, then this method returns null.
     */
    getConnectedTransaction(): Transaction | null;
    equals(o: any): boolean;
    private arraysEqual;
    hashCode(): number;
    private stringHashCode;
    toString(): string;
}
//# sourceMappingURL=TransactionInput.d.ts.map