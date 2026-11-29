/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { Message } from './Message';
import { Sha256Hash } from './Sha256Hash';
import { Transaction } from './Transaction';
import { NetworkParameters } from '../params/NetworkParameters';
import { MessageSerializer } from './MessageSerializer';
import { BlockType } from './BlockType';
import { TokenInfo } from './TokenInfo';
/**
 * <p>
 * A block is a group of transactions, and is one of the fundamental data
 * structures of the Bitcoin system. It records a set of {@link Transaction}s
 * together with some data that links it into a place in the global block
 * structure, and proves that a difficult calculation was done over its
 * contents. See <a href="http://bitcoin.net/bigt-ai.pdf">the white paper</a>
 * for more detail on blocks.
 * <p/>
 *
 * <p>
 * To get a block, you can either build one from the raw bytes you can get from
 * another implementation, or request one specifically using
 * </p>
 *
 */
export declare class Block extends Message {
    private static readonly log;
    private version;
    private prevBlockHash;
    private prevBranchBlockHash;
    private merkleRoot;
    private time;
    private difficultyTarget;
    private lastMiningRewardBlock;
    private nonce;
    private minerAddress;
    private blockType;
    setBlockType(blockType: BlockType): void;
    setMinerAddress(minerAddress: Uint8Array): void;
    setDifficultyTarget(difficultyTarget: number): void;
    getProposerKeyBundle(): Uint8Array | null;
    setProposerKeyBundle(b: Uint8Array | null): void;
    getProposerSignatureBundle(): Uint8Array | null;
    setProposerSignatureBundle(b: Uint8Array | null): void;
    private height;
    private proposerKeyBundle;
    private proposerSignatureBundle;
    /** If null, it means this object holds only the headers. */
    private transactions;
    getTransactions(): Transaction[] | null;
    /** Stores the hash of the block. If null, getHash() will recalculate it. */
    private hash;
    protected headerBytesValid: boolean;
    protected transactionBytesValid: boolean;
    protected optimalEncodingMessageSize: number;
    private static txCounter;
    private static gen;
    constructor(params: NetworkParameters);
    static setBlock2(params: NetworkParameters, setVersion: number): Block;
    static createBlock(networkParameters: NetworkParameters, r1: Block, r2: Block): Block;
    static setBlock7(params: NetworkParameters, prevBlockHash: Sha256Hash, prevBranchBlockHash: Sha256Hash, blocktype: BlockType, minTime: number, lastMiningRewardBlock: number, difficultyTarget: number): Block;
    /**
     * Construct a block object from the Bitcoin wire format.
     *
     * @param params       NetworkParameters object.
     * @param payloadBytes the payload to extract the block from.
     * @param offset       The location of the first payload byte within the array.
     * @param serializer   the serializer to use for this message.
     * @param length       The length of message if known. Usually this is provided
     *                     when deserializing of the wire as the length will be
     *                     provided as part of the header. If unknown then set to
     *                     Message.UNKNOWN_LENGTH
     */
    static setBlock5(params: NetworkParameters, payloadBytes: Uint8Array, offset: number, serializer: MessageSerializer<NetworkParameters>, length: number): Block;
    isBLOCKTYPE_INITIAL(): boolean;
    /**
     * Parse transactions from the block.
     *
     * @param transactionsOffset Offset of the transactions within the block. Useful
     *                           for non-Bitcoin chains where the block header may
     *                           not be a fixed size.
     */
    protected parseTransactions(transactionsOffset: number): void;
    protected parse(lengthArg?: number): void;
    getOptimalEncodingMessageSize(): number;
    writeHeader(stream: any): void;
    private static writeNullableBytes;
    private readNullableBytes;
    writePoW(stream: any): void;
    private writeTransactions;
    /**
     * Special handling to check if we have a valid byte array for both header and
     * transactions
     */
    bitcoinSerialize(): Uint8Array;
    protected bitcoinSerializeToStream(stream: any): void;
    /**
     * Provides a reasonable guess at the byte length of the transactions part of
     * the block. The returned value will be accurate in 99% of cases and in those
     * cases where not will probably slightly oversize. This is used to preallocate
     * the underlying byte array for a ByteArrayOutputStream. If the size is under
     * the real value the only penalty is resizing of the underlying byte array.
     */
    private guessTransactionsLength;
    protected unCache(): void;
    private unCacheHeader;
    private unCacheTransactions;
    /**
     * Calculates the block hash by serializing the block and hashing the resulting
     * bytes.
     */
    private calculateHash;
    /**
     * Calculates the hash relevant for PoW difficulty checks.
     */
    /**
     * Returns the hash of the block (which for a valid, solved block should be
     * below the target) in the form seen on the block explorer. If you call this on
     * block 1 in the mainnet chain you will get
     * "00000000839a8e6886ab5951d76f411475428afc90947ee320161bbf18eb6048".
     */
    getHashAsString(): string;
    /**
     * Returns the hash of the block (which for a valid, solved block should be
     * below the target). Big endian.
     */
    getHash(): Sha256Hash;
    /**
     * The number that is one greater than the largest representable SHA-256 hash.
     */
    private static readonly LARGEST_HASH;
    /**
     * Returns the work represented by this block.
     * <p>
     *
     * Work is defined as the number of tries needed to solve a block in the average
     * case. Consider a difficulty target that covers 5% of all possible hash
     * values. Then the work of the block will be 20. As the target gets lower, the
     * amount of work goes up.
     */
    getWork(): bigint;
    /** Returns a copy of the block */
    cloneAsHeader(): Block;
    /** Copy the block into the provided block. */
    protected copyBitcoinHeaderTo(block: Block): void;
    /**
     * Returns a multi-line string containing a description of the contents of the
     * block. Use for debugging purposes only.
     */
    toString(): string;
    /**
     * Returns the difficulty target as a 256 bit value that can be compared to a
     * SHA-256 hash. Inside a block the target is represented using a compact form.
     * If this form decodes to a value that is out of bounds, an exception is
     * thrown.
     */
    getDifficultyTargetAsInteger(): bigint;
    private checkTimestamp;
    private checkSigOps;
    private checkMerkleRoot;
    getMinerAddress(): Uint8Array;
    private calculateMerkleRoot;
    getMerkleRoot(): Sha256Hash;
    private buildMerkleTree;
    /**
     * Checks the block data to ensure it follows the rules laid out in the network
     * parameters. Specifically, throws an exception if the proof of work is
     * invalid, or if the timestamp is too far from what it should be. This is
     * <b>not</b> everything that is required for a block to be valid, only what is
     * checkable independent of the chain and without a transaction index.
     *
     */
    verifyHeader(): void;
    verifyProposer(): boolean;
    computeProposerSigningHash(): Uint8Array;
    /**
     * Checks the block contents formally
     *
     * @throws VerificationException if there was an error verifying the block.
     */
    verifyTransactions(): void;
    private getMaxBlockSize;
    /**
     * Verifies both the header and that the transactions hash to the merkle root.
     *
     */
    verify(): void;
    equals(o: any): boolean;
    hashCode(): number;
    /** Exists only for unit testing. */
    setMerkleRoot(value: Sha256Hash | null): void;
    /**
     * Adds a transaction to this block. The nonce and merkle root are invalid after
     * this.
     */
    addTransaction(t: Transaction): void;
    /**
     * Returns the version of the block data structure as defined by the Bitcoin
     * protocol.
     */
    getVersion(): number;
    /**
     * Returns the hash of the previous trunk block in the chain, as defined by the
     * block header.
     */
    getPrevBlockHash(): Sha256Hash;
    setPrevBlockHash(prevBlockHash: Sha256Hash): void;
    /**
     * Returns the hash of the previous branch block in the chain, as defined by the
     * block header.
     */
    getPrevBranchBlockHash(): Sha256Hash;
    setPrevBranchBlockHash(prevBranchBlockHash: Sha256Hash): void;
    /**
     * Returns the time at which the block was solved and broadcast, according to
     * the clock of the solving node. This is measured in seconds since the UNIX
     * epoch (midnight Jan 1st 1970).
     */
    getTimeSeconds(): number;
    /**
     * Returns the time at which the block was solved and broadcast, according to
     * the clock of the solving node.
     */
    getTime(): Date;
    setTime(time: number): void;
    /**
     * Returns the nonce, an arbitrary value that exists only to make the hash of
     * the block header fall below the difficulty target.
     */
    getNonce(): number;
    /** Sets the nonce and clears any cached data. */
    setNonce(nonce: number): void;
    allowCoinbaseTransaction(): boolean;
    getLastMiningRewardBlock(): number;
    getDifficultyTarget(): number;
    getHeight(): number;
    getBlockType(): BlockType;
    setHeight(height: number): void;
    /**
     * Add a coinbase transaction to this block.
     * This is used for token creation and other coinbase operations.
     */
    addCoinbaseTransaction(pubKeyTo: Uint8Array, value: any, tokenInfo?: TokenInfo | null, memoInfo?: any | null): void;
}
//# sourceMappingURL=Block.d.ts.map