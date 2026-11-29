/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { ChildMessage } from "./ChildMessage";
import { NetworkParameters } from "../params/NetworkParameters";
import { Sha256Hash } from "./Sha256Hash";
import { TransactionInput } from "./TransactionInput";
import { TransactionOutput } from "./TransactionOutput";
import { TransactionOutPoint } from "./TransactionOutPoint";
import { Block } from "./Block";
import { Coin } from "./Coin";
import { Address } from "./Address";
import { PQKey } from "../crypto/pq/PQKey";
import { SignatureBundle } from "../crypto/pq/SignatureBundle";
import { ECKey } from "./ECKey";
import { Script } from "../script/Script";
import { TransactionBag } from "./TransactionBag";
import { SigHash } from "./SigHash";
import { MessageSerializer } from "./MessageSerializer";
import { TransactionSignature } from "../crypto/TransactionSignature";
/**
 * <p>
 * A transaction represents the movement of coins from some addresses to some
 * other addresses.
 * </p>
 *
 * <p>
 * Transactions are the fundamental atoms and have many powerful features.
 * </p>
 *
 * <p>
 * Instances of this class are not safe for use by multiple threads.
 * </p>
 */
export declare class Transaction extends ChildMessage {
    /**
     * Threshold for lockTime: below this value it is interpreted as block number,
     * otherwise as timestamp.
     **/
    static readonly LOCKTIME_THRESHOLD: number;
    /** Same but as a BigInteger for CHECKLOCKTIMEVERIFY */
    static readonly LOCKTIME_THRESHOLD_BIG: bigint;
    version: number;
    private inputs;
    private outputs;
    private lockTime;
    private hash;
    private appearsInHashes;
    private optimalEncodingMessageSize;
    private purpose;
    /**
     * This field can be used to record the memo of the payment request that
     * initiated the transaction. It's optional.
     */
    private memo;
    private data;
    private dataSignature;
    private dataClassName;
    private toAddressInSubtangle;
    private pqKeyBundle;
    private pqSignatureBundle;
    getPqKeyBundle(): Uint8Array | null;
    setPqKeyBundle(b: Uint8Array | null): void;
    getPqSignatureBundle(): Uint8Array | null;
    setPqSignatureBundle(b: Uint8Array | null): void;
    getToAddressInSubtangle(): Uint8Array | null;
    setToAddressInSubtangle(b: Uint8Array | null): void;
    getData(): Uint8Array | null;
    setData(data: Uint8Array | null): void;
    getDataSignature(): Uint8Array | null;
    setDataSignature(signature: Uint8Array | null): void;
    getDataClassName(): string | null;
    setDataClassName(className: string | null): void;
    getMemo(): string | null;
    setMemo(memo: string | null): void;
    getInputs(): TransactionInput[];
    getInput(index: number): TransactionInput;
    getOutputs(): TransactionOutput[];
    verify(): void;
    isTimeLocked(): boolean;
    isOptInFullRBF(): boolean;
    getSigOpCount(): number;
    getParentBlock(): Block | null;
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the script that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignatureScript(inputIndex: number, redeemScript: Script, type: SigHash, anyoneCanPay: boolean): Sha256Hash;
    /**
     * Creates a transaction from the given serialized bytes, eg, from a block or a
     * tx network message.
     */
    static setTransaction2(params: NetworkParameters, payloadBytes: Uint8Array): Transaction;
    /**
     * Creates a transaction by reading payload starting from offset bytes in.
     * Length of a transaction is fixed.
     */
    static setTransaction3(params: NetworkParameters, payload: Uint8Array, offset: number): Transaction;
    /**
     * Creates a transaction by reading payload starting from offset bytes in.
     * Length of a transaction is fixed.
     *
     * @param params  NetworkParameters object.
     * @param payload Bitcoin protocol formatted byte array containing message
     *                content.
     * @param offset  The location of the first payload byte within the array.
     * @param length  The length of message if known. Usually this is provided when
     *                deserializing of the wire as the length will be provided as
     *                part of the header. If unknown then set to
     *                Message.UNKNOWN_LENGTH
     */
    static fromTransaction6(params: NetworkParameters, payload: Uint8Array, offset: number, parent: Block | null, serializer: MessageSerializer<NetworkParameters>, length: number): Transaction;
    /**
     * Creates a transaction by reading payload. Length of a transaction is fixed.
     */
    static fromTransaction5(params: NetworkParameters, payload: Uint8Array, parent: Block | null, serializer: MessageSerializer<NetworkParameters>, length: number): Transaction;
    static createCoinbaseTransaction(params: NetworkParameters, to: Uint8Array, value: Coin, tokenInfo?: any | null, // Use any for now to fix TokenInfo error
    memoInfo?: any | null): Transaction;
    /**
     * Returns the transaction hash as you see them in the block explorer.
     */
    getHash(): Sha256Hash;
    calcHash(): Sha256Hash;
    private calculateMemoLen;
    private calculateDataSignatureLen;
    /**
     * Used by BitcoinSerializer. The serializer has to calculate a hash for
     * checksumming so to avoid wasting the considerable effort a set method is
     * provided so the serializer can set it.
     * <p>
     * No verification is performed on this hash.
     */
    setHash(hash: Sha256Hash): void;
    getHashAsString(): string;
    /**
     * Calculates the sum of the outputs that are sending coins to a key in the
     * wallet.
     */
    getValueSentToMe(transactionBag: TransactionBag): Coin;
    /**
     * Returns a map of block [hashes] which contain the transaction mapped to
     * relativity counters, or null if this transaction doesn't have that data
     * because it's not stored in the wallet or because it has never appeared in a
     * block.
     */
    getAppearsInHashes(): Map<Sha256Hash, number> | null;
    addBlockAppearance(blockHash: Sha256Hash, relativityOffset: number): void;
    /**
     * Gets the sum of the outputs of the transaction. If the outputs are less than
     * the inputs, it does not count the fee.
     *
     * @return the sum of the outputs regardless of who owns them.
     */
    getOutputSum(): bigint;
    /**
     * Returns true if any of the outputs is marked as spent.
     */
    isAnyOutputSpent(): boolean;
    /**
     * Returns false if this transaction has at least one output that is owned by
     * the given wallet and unspent, true otherwise.
     */
    isEveryOwnedOutputSpent(transactionBag: TransactionBag): boolean;
    setUpdateTime(updatedAt: Date): void;
    /**
     * @deprecated Instead use SigHash.ANYONECANPAY.value or
     *             SigHash.ANYONECANPAY.byteValue() as appropriate.
     */
    static readonly SIGHASH_ANYONECANPAY_VALUE: number;
    protected unCache(): void;
    protected static calcLength(buf: Uint8Array, offset: number): number;
    protected parse(): void;
    getOptimalEncodingMessageSize(): number;
    /**
     * The priority (coin age) calculation doesn't use the regular message size, but
     * rather one adjusted downwards for the number of inputs. The goal is to
     * incentivise cleaning up the UTXO set with free transactions, if one can do
     * so.
     */
    getMessageSizeForPriorityCalc(): number;
    /**
     * A coinbase transaction is one that creates a new coin.
     */
    isCoinBase(): boolean;
    /**
     * A human readable version of the transaction useful for debugging. The format
     * is not guaranteed to be stable.
     *
     */
    toString(): string;
    /**
     * Removes all the inputs from this transaction. Note that this also invalidates
     * the length attribute
     */
    clearInputs(): void;
    /**
     * Adds an input to this transaction that imports value from the given output.
     * Note that this input is <i>not</i> complete and after every input is added
     * with and every output is added with , a {@link TransactionSigner} must be
     * used to finalize the transaction and finish the inputs off. Otherwise it
     * won't be accepted by the network.
     *
     * @return the newly created input.
     */
    addInput2(blockHash: Sha256Hash | null, from: TransactionOutput): TransactionInput;
    addInput(input: TransactionInput): TransactionInput;
    addInput1(input: TransactionInput): TransactionInput;
    protected adjustLength2(newArraySize: number, adjustment: number): void;
    /**
     * Adds a new and fully signed input for the given parameters. Note that this
     * method is <b>not</b> thread safe and requires external synchronization.
     * Please refer to general documentation on Bitcoin scripting and contracts to
     * understand the values of sigHash and anyoneCanPay: otherwise you can use the
     * other form of this method that sets them to typical defaults.
     *
     * @throws ScriptException if the scriptPubKey is not a pay to address or pay to
     *                         pubkey script.
     */
    addSignedInput(prevOut: TransactionOutPoint, scriptPubKey: Script, sigKey: ECKey | PQKey, sigHash?: SigHash, anyoneCanPay?: boolean): Promise<TransactionInput>;
    signInputs(prevOut: TransactionOutPoint, scriptPubKey: Script, sigKey: ECKey | PQKey): Promise<void>;
    /**
     * Same as
     * {@link #addSignedInput(TransactionOutPoint, net.bigt-ai.script.Script, ECKey, net.bigt-ai.core.Transaction.SigHash, boolean)}
     * but defaults to {@link SigHash#ALL} and "false" for the anyoneCanPay flag.
     * This is normally what you want.
     */
    addSignedInputDefault(prevOut: TransactionOutPoint, scriptPubKey: Script, sigKey: ECKey | PQKey): Promise<TransactionInput>;
    private signEc;
    /**
     * Removes all the outputs from this transaction. Note that this also
     * invalidates the length attribute
     */
    clearOutputs(): void;
    /**
     * Creates an output based on the given address and value, adds it to this
     * transaction, and returns the new output.
     */
    addOutputAddress(value: Coin, address: Address): TransactionOutput;
    /**
     * Creates an output that pays to the given pubkey directly (no address) with
     * the given value, adds it to this transaction, and returns the new output.
     */
    addOutputEckey(value: Coin, pubkey: PQKey): TransactionOutput;
    /**
     * Adds the given output to this transaction. The output must be completely
     * initialized. Returns the given output.
     */
    addOutput(to: TransactionOutput): TransactionOutput;
    /**
     * Creates an output paying to the given key, dispatching to the legacy
     * address form for EC keys and the PQ key form for PQ keys.
     */
    addOutput(value: Coin, key: ECKey | PQKey): TransactionOutput;
    /**
     * Creates an output that pays to the given script. The address and key forms
     * are specialisations of this method, you won't normally need to use it unless
     * you're doing unusual things.
     */
    addOutputScript(value: Coin, script: Script): TransactionOutput;
    /**
     * Calculates a signature that is valid for being inserted into the input at the
     *    given position. This is simply a wrapper around calling
     * {@link Transaction#hashForSignature(int, byte[], net.bigt-ai.core.Transaction.SigHash, boolean)}
     * followed by {@link PQKey#sign(Sha256Hash)} and then returning a
     * SignatureBundle.
     *
     * @param inputIndex   Which input to calculate the signature for, as an index.
     * @param key          The private key used to calculate the signature.
     * @param redeemScript Byte-exact contents of the scriptPubKey that is being
     *                     satisified, or the P2SH redeem script.
     * @param hashType     Signing mode, see the enum for documentation.
     * @param anyoneCanPay Signing mode, see the SigHash enum for documentation.
     * @return A SignatureBundle.
     */
    calculateSignature(inputIndex: number, key: ECKey | PQKey, redeemScript: Uint8Array, hashType: SigHash, anyoneCanPay: boolean): Promise<TransactionSignature | SignatureBundle>;
    calculateSignature2(inputIndex: number, key: ECKey | PQKey, redeemScript: Script, hashType: SigHash, anyoneCanPay: boolean): Promise<TransactionSignature | SignatureBundle>;
    private ecSign;
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the bytes that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignature(inputIndex: number, redeemScript: Uint8Array, type: SigHash, anyoneCanPay: boolean): Sha256Hash;
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the script that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignature2(inputIndex: number, redeemScript: Script, type: SigHash, anyoneCanPay: boolean): Sha256Hash;
    /**
     * This is required for signatures which use a sigHashType which cannot be
     * represented using SigHash and anyoneCanPay See transaction
     * c99c49da4c38af669dea436d3e73780dfdb6c1ecf9958baa52960e8baee30e73, which has
     * sigHashType 0
     */
    hashForSignature3(inputIndex: number, connectedScript: Uint8Array, sigHashType: number): Sha256Hash;
    protected bitcoinSerializeForSignature(stream: any): void;
    protected bitcoinSerializeForSignatureHash(stream: any): void;
    unsafeBitcoinSerialize(): Uint8Array;
    unsafeBitcoinSerializeForSignature(): Uint8Array;
    protected bitcoinSerializeToStream(stream: any): void;
    /**
     * Transactions can have an associated lock time, specified either as a block
     * height or in seconds since the UNIX epoch. A transaction is not allowed to be
     * confirmed by miners until the lock time is reached, and since Bitcoin 0.8+ a
     * transaction that did not end its lock period (non final) is considered to be
     * non standard and won't be relayed or included in the memory pool either.
     */
    getLockTime(): number;
    /**
     * Transactions can have an associated lock time, specified either as a block
     * height or in seconds since the UNIX epoch. A transaction is not allowed to be
     * confirmed by miners until the lock time is reached, and since Bitcoin 0.8+ a
     * transaction that did not end its lock period (non final) is considered to be
     * non standard and won't be relayed or included in the memory pool either.
     */
    setLockTime(lockTime: number): void;
    /**
     * Serialize the transaction excluding memo and dataSignature fields
     * This is used for calculating the transaction hash using positive counting approach.
     */
    private bitcoinSerializeWithoutMemoAndDataSignature;
}
//# sourceMappingURL=Transaction.d.ts.map