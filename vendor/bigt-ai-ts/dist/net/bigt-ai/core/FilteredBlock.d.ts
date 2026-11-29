import { Block } from './Block';
import { PartialMerkleTree } from './PartialMerkleTree';
import { Sha256Hash } from './Sha256Hash';
import { Transaction } from './Transaction';
import { NetworkParameters } from '../params/NetworkParameters';
import { Message } from './Message';
/**
 * <p>A FilteredBlock is used to relay a block with its transactions filtered using a {@link BloomFilter}. It consists
 * of the block header and a {@link PartialMerkleTree} which contains the transactions which matched the filter.</p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export declare class FilteredBlock extends Message {
    private header;
    private merkleTree;
    private cachedTransactionHashes;
    private associatedTransactions;
    constructor(params: NetworkParameters, payloadBytes: Uint8Array);
    constructor(params: NetworkParameters, header: Block, pmt: PartialMerkleTree);
    bitcoinSerializeToStream(stream: any): void;
    protected parse(): void;
    /**
     * Gets a list of leaf hashes which are contained in the partial merkle tree in this filtered block
     *
     * @throws ProtocolException If the partial merkle block is invalid or the merkle root of the partial merkle block doesnt match the block header
     */
    getTransactionHashes(): Sha256Hash[];
    /**
     * Gets a copy of the block header
     */
    getBlockHeader(): Block;
    /** Gets the hash of the block represented in this Filtered Block */
    getHash(): Sha256Hash;
    /**
     * Provide this FilteredBlock with a transaction which is in its Merkle tree.
     * @return false if the tx is not relevant to this FilteredBlock
     */
    provideTransaction(tx: Transaction): boolean;
    /** Returns the {@link PartialMerkleTree} object that provides the mathematical proof of transaction inclusion in the block. */
    getPartialMerkleTree(): PartialMerkleTree;
    /** Gets the set of transactions which were provided using provideTransaction() which match in getTransactionHashes() */
    getAssociatedTransactions(): Map<Sha256Hash, Transaction>;
    /** Number of transactions in this block, before it was filtered */
    getTransactionCount(): number;
    equals(o: any): boolean;
    hashCode(): number;
    toString(): string;
    private hashBuffer;
}
//# sourceMappingURL=FilteredBlock.d.ts.map