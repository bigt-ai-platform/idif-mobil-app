/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
/**
 * TransactionOutput class
 *
 * NOTE: This class uses lazy initialization for Coin constants to avoid circular dependencies
 * during module loading. Always use CoinConstants.[CONSTANT_NAME] instead of direct Coin
 * static properties when possible.
 *
 * For circular dependency avoidance, this class uses dynamic imports via bigt-ai-wrapper
 * which are initialized only when needed.
 */
import { ChildMessage } from "./ChildMessage";
import type { Script } from "../script/Script";
import { NetworkParameters } from "../params/NetworkParameters";
import { Address } from "./Address";
import { PQKey } from "../crypto/pq/PQKey";
import { Coin } from "./Coin";
import { Sha256Hash } from "./Sha256Hash";
import type { TransactionInput } from "./TransactionInput";
import { TransactionBag } from "./TransactionBag";
import { Transaction } from "./Transaction";
import { TransactionOutPoint } from "./TransactionOutPoint";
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
export declare class TransactionOutput extends ChildMessage {
    private value;
    private scriptBytes;
    private scriptPubKey;
    private availableForSpending;
    private spentBy;
    private scriptLen;
    private tokenLen;
    private description;
    constructor(params: NetworkParameters, parent: Transaction | null, value: Coin, scriptBytes: Uint8Array);
    /**
     * Deserializes a transaction output message. This is usually part of a
     * transaction message.
     *
     * @param params
     *            NetworkParameters object.
     * @param payload
     *            Bitcoin protocol formatted byte array containing message
     *            content.
     * @param offset
     *            The location of the first payload byte within the array.
     * @param serializer
     *            the serializer to use for this message.
     * @throws ProtocolException
     */
    static fromTransactionOutput(params: NetworkParameters, parent: Transaction | null, payload: Uint8Array, offset: number, serializer: any): TransactionOutput;
    /**
     * Creates an output that sends 'value' to the given address (public key
     * hash). The amount should be created with something like
     * {@link Coin#valueOf(int, int)}. Typically you would use
     * {@link Transaction#addOutput(Coin, Address)} instead of creating a
     * TransactionOutput directly.
     */
    static fromAddress(params: NetworkParameters, parent: Transaction | null, value: Coin, to: Address): TransactionOutput;
    /**
     * Creates an output that sends 'value' to the given public key using a
     * simple CHECKSIG script (no addresses). The amount should be created with
     * something like {@link Coin#valueOf(int, int)}. Typically you would use
     * {@link Transaction#addOutput(Coin, PQKey)} instead of creating an output
     * directly.
     */
    static fromCoinKey(params: NetworkParameters, parent: Transaction | null, value: Coin, to: PQKey): TransactionOutput;
    getScriptPubKey(): Script;
    /**
     * <p>
     * If the output script pays to an address as in
     * <a href="https://bitcoin.org/en/developer-guide#term-p2pkh"> P2PKH</a>,
     * return the address of the receiver, i.e., a base58 encoded hash of the
     * public key in the script.
     * </p>
     *
     * @param networkParameters
     *            needed to specify an address
     * @return null, if the output script is not the form <i>OP_DUP OP_HASH160
     *         <PubkeyHash> OP_EQUALVERIFY OP_CHECKSIG</i>, i.e., not P2PKH
     * @return an address made out of the public key hash
     */
    getAddressFromP2PKHScript(networkParameters: NetworkParameters): Address | null;
    /**
     * <p>
     * If the output script pays to a redeem script, return the address of the
     * redeem script as described by, i.e., a base58 encoding of [one-byte
     * version][20-byte hash][4-byte checksum], where the 20-byte hash refers to
     * the redeem script.
     * </p>
     *
     * <p>
     * P2SH is described by <a href=
     * "https://github.com/bitcoin/bips/blob/master/bip-0016.mediawiki">BIP
     * 16</a> and
     * <a href="https://bitcoin.org/en/developer-guide#p2sh-scripts">documented
     * in the Bitcoin Developer Guide</a>.
     * </p>
     *
     * @param networkParameters
     *            needed to specify an address
     * @return null if the output script does not pay to a script hash
     * @return an address that belongs to the redeem script
     */
    getAddressFromP2SH(networkParameters: NetworkParameters): Address | null;
    protected parse(): void;
    bitcoinSerializeToStream(stream: any): void;
    /**
     * Returns the value of this output. This is the amount of currency that the
     * destination address receives.
     */
    getValue(): Coin;
    /**
     * Sets the value of this output.
     */
    setValue(value: Coin): void;
    /**
     * Gets the index of this output in the parent transaction, or throws if
     * this output is free standing. Iterates over the parents list to discover
     * this.
     */
    getIndex(): number;
    /**
     * Sets this objects availableForSpending flag to false and the spentBy
     * pointer to the given input. If the input is null, it means this output
     * was signed over to somebody else rather than one of our own keys.
     *
     * @throws IllegalStateException
     *             if the transaction was already marked as spent.
     */
    markAsSpent(input: TransactionInput): void;
    /**
     * Resets the spent pointer / availableForSpending flag to null.
     */
    markAsUnspent(): void;
    /**
     * Returns whether {@link TransactionOutput#markAsSpent(TransactionInput)}
     * has been called on this class. A {@link Wallet} will mark a transaction
     * output as spent once it sees a transaction input that is connected to it.
     * Note that this flag can be false when an output has in fact been spent
     * according to the rest of the network if the spending transaction wasn't
     * downloaded yet, and it can be marked as spent when in reality the rest of
     * the network believes it to be unspent if the signature or script
     * connecting to it was not actually valid.
     */
    isAvailableForSpending(): boolean;
    /**
     * The backing script bytes which can be turned into a Script object.
     *
     * @return the scriptBytes
     */
    getScriptBytes(): Uint8Array;
    /**
     * Returns true if this output is to a key in the wallet or to an
     * address/script we are watching.
     */
    isMineOrWatched(transactionBag: TransactionBag): boolean;
    /**
     * Returns true if this output is to a key, or an address we have the keys
     * for, in the wallet.
     */
    isWatched(transactionBag: TransactionBag): boolean;
    /**
     * Returns true if this output is to a key, or an address we have the keys
     * for, in the wallet.
     */
    isMine(transactionBag: TransactionBag): boolean;
    /**
     * Returns a human readable debug string.
     */
    toString(): string;
    /**
     * Returns the connected input.
     */
    getSpentBy(): TransactionInput | null;
    /**
     * Returns the transaction that owns this output.
     */
    getParentTransaction(): Transaction;
    /**
     * Returns the transaction hash that owns this output.
     */
    getParentTransactionHash(): Sha256Hash;
    /**
     * Returns a copy of the output detached from its containing transaction, if
     * need be.
     */
    duplicateDetached(): TransactionOutput;
    equals(o: any): boolean;
    private arraysEqual;
    hashCode(): number;
    getDescription(): string | null;
    setDescription(description: string): void;
    /**
     * Creates a TransactionOutPoint for this output.
     * @param blockHash The block hash.
     * @return A TransactionOutPoint referencing this output.
     */
    getOutPointFor(blockHash: Sha256Hash): TransactionOutPoint;
}
//# sourceMappingURL=TransactionOutput.d.ts.map