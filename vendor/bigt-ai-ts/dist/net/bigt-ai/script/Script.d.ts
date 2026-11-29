import { NetworkParameters } from '../params/NetworkParameters.js';
import { Sha256Hash } from '../core/Sha256Hash.js';
import { Address } from '../core/Address.js';
import { PQKey } from '../crypto/pq/PQKey';
import { ScriptChunk } from './ScriptChunk.js';
import { ECKey } from '../core/ECKey';
import { UnsafeByteArrayOutputStream } from '../core/UnsafeByteArrayOutputStream.js';
/**
 * <p>Programs embedded inside transactions that control redemption of payments.</p>
 *
 * <p>Bitcoin transactions don't specify what they do directly. Instead <a href="https://en.bitcoin.it/wiki/Script">a
 * small binary stack language</a> is used to define programs that when evaluated return whether the transaction
 * "accepts" or rejects the other transactions connected to it.</p>
 *
 * <p>In SPV mode, scripts are not run, because that would require all transactions to be available and lightweight
 * clients don't have that data. In full mode, this class is used to run the interpreted language. It also has
 * static methods for building scripts.</p>
 */
export declare class Script {
    protected chunks: ScriptChunk[];
    protected program: Uint8Array;
    private creationTimeSeconds;
    private static readonly log;
    static readonly MAX_SCRIPT_ELEMENT_SIZE = 50000;
    static readonly SIG_SIZE = 75;
    /** Max number of sigops allowed in a standard p2sh redeem script */
    static readonly MAX_P2SH_SIGOPS = 15;
    /** Creates an empty script that serializes to nothing. */
    constructor();
    constructor(chunks: ScriptChunk[]);
    /**
     * Construct a Script that copies and wraps the programBytes array. The array is parsed and checked for syntactic
     * validity.
     * @param programBytes Array of program bytes from a transaction.
     */
    constructor(programBytes: Uint8Array);
    constructor(programBytes: Uint8Array, creationTimeSeconds: number);
    getCreationTimeSeconds(): number;
    setCreationTimeSeconds(creationTimeSeconds: number): void;
    /**
     * Returns the program opcodes as a string, for example "[1234] DUP HASH160"
     */
    toString(): string;
    /** Returns the serialized program as a newly created byte array. */
    getProgram(): Uint8Array;
    /** Returns an immutable list of the scripts parsed form. Each chunk is either an opcode or data element. */
    getChunks(): ScriptChunk[];
    /**
     * <p>To run a script, first we parse it which breaks it up into chunks representing pushes of data or logical
     * opcodes. Then we can run the parsed chunks.</p>
     *
     * <p>The reason for this split, instead of just interpreting directly, is to make it easier
     * to reach into a programs structure and pull out bits of data without having to run it.
     * This is necessary to render the to/from addresses of transactions in a user interface.
     * Bitcoin Core does something similar.</p>
     */
    private parse;
    /**
     * Returns true if this script is of the form <pubkey> OP_CHECKSIG. This form was originally intended for transactions
     * where the peers talked to each other directly via TCP/IP, but has fallen out of favor with time due to that mode
     * of operation being susceptible to man-in-the-middle attacks. It is still used in coinbase outputs and can be
     * useful more exotic types of transaction, but today most payments are to addresses.
     */
    isSentToRawPubKey(): boolean;
    /**
     * Returns true if this script is of the form DUP HASH160 <pubkey hash> EQUALVERIFY CHECKSIG, ie, payment to an
     * address like 1VayNert3x1KzbpzMGt2qdqrAThiRovi8. This form was originally intended for the case where you wish
     * to send somebody money with a written code because their node is offline, but over time has become the standard
     * way to make payments due to the short and recognizable base58 form addresses come in.
     */
    isSentToAddress(): boolean;
    /**
     * An alias for isPayToScriptHash.
     */
    isSentToP2SH(): boolean;
    /**
     * <p>If a program matches the standard template DUP HASH160 <pubkey hash> EQUALVERIFY CHECKSIG
     * then this function retrieves the third element.
     * In this case, this is useful for fetching the destination address of a transaction.</p>
     *
     * <p>If a program matches the standard template HASH160 <script hash> EQUAL
     * then this function retrieves the second element.
     * In this case, this is useful for fetching the hash of the redeem script of a transaction.</p>
     *
     * <p>Otherwise it throws a ScriptException.</p>
     *
     */
    getPubKeyHash(): Uint8Array;
    /**
     * Returns the public key in this script. If a script contains two constants and nothing else, it is assumed to
     * be a scriptSig (input) for a pay-to-address output and the second constant is returned (the first is the
     * signature). If a script contains a constant and an OP_CHECKSIG opcode, the constant is returned as it is
     * assumed to be a direct pay-to-key scriptPubKey (output) and the first constant is the public key.
     *
     * @throws ScriptException if the script is none of the named forms.
     */
    getPubKey(): Uint8Array;
    /**
     * Retrieves the sender public key from a LOCKTIMEVERIFY transaction
     * @return
     * @throws ScriptException
     */
    getCLTVPaymentChannelSenderPubKey(): Uint8Array;
    /**
     * Retrieves the recipient public key from a LOCKTIMEVERIFY transaction
     * @return
     * @throws ScriptException
     */
    getCLTVPaymentChannelRecipientPubKey(): Uint8Array;
    getCLTVPaymentChannelExpiry(): any;
    /**
     * For 2-element [input] scripts assumes that the paid-to-address can be derived from the public key.
     * The concept of a "from address" isn't well defined in Bitcoin and you should not assume the sender of a
     * transaction can actually receive coins on it. This method may be removed in future.
     */
    getFromAddress(params: NetworkParameters): Address;
    /**
     * Gets the destination address from this script, if it's in the required form (see getPubKey).
     */
    getToAddress(params: NetworkParameters): Address;
    getToAddress(params: NetworkParameters, forcePayToPubKey: boolean): Address;
    /**
     * Writes out the given byte buffer to the output stream with the correct opcode prefix
     * To write an integer call writeBytes(out, Utils.reverseBytes(Utils.encodeMPI(val, false)));
     */
    static writeBytes(os: UnsafeByteArrayOutputStream, buf: Uint8Array): void;
    /** Creates a program that requires at least N of the given keys to sign, using OP_CHECKMULTISIG. */
    static createMultiSigOutputScript(threshold: number, pubkeys: PQKey[]): Script;
    static createInputScript(signature: Uint8Array, pubkey: Uint8Array): Script;
    static createInputScript(signature: Uint8Array): Script;
    /**
     * Creates an incomplete scriptSig that, once filled with signatures, can redeem output containing this scriptPubKey.
     * Instead of the signatures resulting script has OP_0.
     * Having incomplete input script allows to pass around partially signed tx.
     * It is expected that this program later on will be updated with proper signatures.
     */
    createEmptyInputScript(key: ECKey | PQKey | null, redeemScript: Script | null): Script;
    /**
     * Returns a copy of the given scriptSig with the signature inserted in the given position.
     */
    getScriptSigWithSignature(scriptSig: Script, sigBytes: Uint8Array, index: number): Script;
    /**
     * Returns the index where a signature by the key should be inserted.  Only applicable to
     * a P2SH scriptSig.
     */
    getSigInsertionIndex(hash: Sha256Hash, signingKey: PQKey): number;
    private findKeyInRedeem;
    /**
     * Returns a list of the keys required by this script, assuming a multi-sig script.
     *
     * @throws ScriptException if the script type is not understood or is pay to address or is P2SH (run this method on the "Redeem script" instead).
     */
    getPubKeys(): PQKey[];
    private findSigInRedeem;
    private static countSigOps;
    /**
     * Decode an opcode back to its corresponding value.
     * @deprecated Use decodeFromOpN from ScriptOpCodes instead to avoid circular dependencies.
     */
    static decodeFromOpN(opcode: number): number;
    /**
     * Encode a value (-1 to 16) into its corresponding opcode.
     * @deprecated Use encodeToOpN from ScriptOpCodes instead to avoid circular dependencies.
     */
    static encodeToOpN(value: number): number;
    /**
     * Gets the count of regular SigOps in the script program (counting multisig ops as 20)
     */
    static getSigOpCount(program: Uint8Array): number;
    /**
     * Gets the count of P2SH Sig Ops in the Script scriptSig
     */
    static getP2SHSigOpCount(scriptSig: Uint8Array): number;
    /**
     * Returns number of signatures required to satisfy this script.
     */
    getNumberOfSignaturesRequiredToSpend(): number;
    /**
     * Returns number of bytes required to spend this script. It accepts optional PQKey and redeemScript that may
     * be required for certain types of script to estimate target size.
     */
    getNumberOfBytesRequiredToSpend(pubKey: PQKey | null, redeemScript: Script | null): number;
    /**
     * <p>Whether or not this is a scriptPubKey representing a pay-to-script-hash output. In such outputs, the logic that
     * controls reclamation is not actually in the output at all. Instead there's just a hash, and it's up to the
     * spending input to provide a program matching that hash. This rule is "soft enforced" by the network as it does
     * not exist in Bitcoin Core. It means blocks containing P2SH transactions that don't match
     * correctly are considered valid, but won't be mined upon, so they'll be rapidly re-orgd out of the chain. This
     * logic is defined by <a href="https://github.com/bitcoin/bips/blob/master/bip-0016.mediawiki">BIP 16</a>.</p>
     *
     * <p>bitcoinj does not support creation of P2SH transactions today. The goal of P2SH is to allow short addresses
     * even for complex scripts (eg, multi-sig outputs) so they are convenient to work with in things like QRcodes or
     * with copy/paste, and also to minimize the size of the unspent output set (which improves performance of the
     * Bitcoin system).</p>
     */
    isPayToScriptHash(): boolean;
    /**
     * Returns whether this script matches the format used for multisig outputs: [n] [keys...] [m] CHECKMULTISIG
     */
    isSentToMultiSig(): boolean;
    isSentToCLTVPaymentChannel(): boolean;
    private static equalsRange;
    /**
     * Returns the script bytes of inputScript with all instances of the specified script object removed
     */
    static removeAllInstancesOf(inputScript: Uint8Array, chunkToRemove: Uint8Array): Uint8Array<ArrayBuffer>;
    /**
     * Returns the script bytes of inputScript with all instances of the given op code removed
     */
    static removeAllInstancesOfOp(inputScript: Uint8Array, opCode: number): Uint8Array;
    private static castToBool;
    /**
     * Cast a script chunk to a BigInt.
     *
     * @see #castToBigInteger(byte[], int) for values with different maximum
     * sizes.
     * @throws ScriptException if the chunk is longer than 4 bytes.
     */
    private static castToBigInteger;
    isOpReturn(): boolean;
    /**
     * Exposes the script interpreter. Normally you should not use this directly, instead use
     * {@link net.bigt-ai.core.TransactionInput#verify(net.bigt-ai.core.TransactionOutput)} or
     * {@link net.bigt-ai.script.Script#correctlySpends(net.bigt-ai.core.Transaction, long, Script)}. This method
     * is useful if you need more precise control or access to the final state of the stack. This interface is very
     * likely to change in future.
     */
    static executeScript(txContainingThis: any | null, index: number, script: Script, stack: Uint8Array[], verifyFlags: Set<Script.VerifyFlag>): void;
    private static executeCheckLockTimeVerify;
    private static executeCheckSig;
    private static executeMultiSig;
    /**
     * Verifies that this script (interpreted as a scriptSig) correctly spends the given scriptPubKey.
     * @param txContainingThis The transaction in which this input scriptSig resides.
     *                         Accessing txContainingThis from another thread while this method runs results in undefined behavior.
     * @param scriptSigIndex The index in txContainingThis of the scriptSig (note: NOT the index of the scriptPubKey).
     * @param scriptPubKey The connected scriptPubKey containing the conditions needed to claim the value.
     * @param verifyFlags Each flag enables one validation rule. If in doubt, use {@link #correctlySpends(Transaction, long, Script)}
     *                    which sets all flags.
     */
    correctlySpends(txContainingThis: any, scriptSigIndex: number, scriptPubKey: Script, verifyFlags: Set<Script.VerifyFlag>): void;
    private getQuickProgram;
    /**
     * Get the script type.
     * @return The script type.
     */
    getScriptType(): Script.ScriptType;
    equals(o: any): boolean;
    hashCode(): number;
}
export declare namespace Script {
    enum ScriptType {
        NO_TYPE = 0,
        P2PKH = 1,
        PUB_KEY = 2,
        P2SH = 3
    }
    enum VerifyFlag {
        P2SH = 0,
        STRICTENC = 1,
        DERSIG = 2,
        LOW_S = 3,
        NULLDUMMY = 4,
        SIGPUSHONLY = 5,
        MINIMALDATA = 6,
        DISCOURAGE_UPGRADABLE_NOPS = 7,
        CLEANSTACK = 8,
        CHECKLOCKTIMEVERIFY = 9
    }
    const ALL_VERIFY_FLAGS: Set<VerifyFlag>;
}
//# sourceMappingURL=Script.d.ts.map