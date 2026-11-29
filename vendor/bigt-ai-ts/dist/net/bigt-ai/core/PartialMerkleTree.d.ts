import { Sha256Hash } from './Sha256Hash';
import { NetworkParameters } from '../params/NetworkParameters';
import { Message } from './Message';
/**
 * <p>A data structure that contains proofs of block inclusion for one or more transactions, in an efficient manner.</p>
 *
 * <p>The encoding works as follows: we traverse the tree in depth-first order, storing a bit for each traversed node,
 * signifying whether the node is the parent of at least one matched leaf txid (or a matched txid itself). In case we
 * are at the leaf level, or this bit is 0, its merkle node hash is stored, and its children are not explored further.
 * Otherwise, no hash is stored, but we recurse into both (or the only) child branch. During decoding, the same
 * depth-first traversal is performed, consuming bits and hashes as they were written during encoding.</p>
 *
 * <p>The serialization is fixed and provides a hard guarantee about the encoded size,
 * <tt>SIZE &lt;= 10 + ceil(32.25*N)</tt> where N represents the number of leaf nodes of the partial tree. N itself
 * is bounded by:</p>
 *
 * <p>
 * N &lt;= total_transactions<br>
 * N &lt;= 1 + matched_transactions*tree_height
 * </p>
 *
 * <p><pre>The serialization format:
 *  - uint32     total_transactions (4 bytes)
 *  - varint     number of hashes   (1-3 bytes)
 *  - uint256[]  hashes in depth-first order (&lt;= 32*N bytes)
 *  - varint     number of bytes of flag bits (1-3 bytes)
 *  - byte[]     flag bits, packed per 8 in a byte, least significant bit first (&lt;= 2*N-1 bits)
 * The size constraints follow from this.</pre></p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export declare class PartialMerkleTree extends Message {
    private transactionCount;
    private matchedChildBits;
    private hashes;
    constructor(params: NetworkParameters, payloadBytes?: Uint8Array, offset?: number);
    /**
     * Constructs a new PMT with the given bit set (little endian) and the raw list of hashes including internal hashes,
     * taking ownership of the list.
     */
    static buildFromLeaves(params: NetworkParameters, includeBits: Uint8Array, allLeafHashes: Sha256Hash[]): PartialMerkleTree;
    bitcoinSerializeToStream(stream: any): void;
    protected parse(): void;
    private static traverseAndBuild;
    private static calcHash;
    private static getTreeWidth;
    private recursiveExtractHashes;
    private static combineLeftRight;
    /**
     * Extracts tx hashes that are in this merkle tree
     * and returns the merkle root of this tree.
     *
     * The returned root should be checked against the
     * merkle root contained in the block header for security.
     *
     * @param matchedHashesOut A list which will contain the matched txn (will be cleared).
     * @return the merkle root of this merkle tree
     * @throws ProtocolException if this partial merkle tree is invalid
     */
    getTxnHashAndMerkleRoot(matchedHashesOut: Sha256Hash[]): Sha256Hash;
    getTransactionCount(): number;
    equals(o: any): boolean;
    hashCode(): number;
    toString(): string;
}
//# sourceMappingURL=PartialMerkleTree.d.ts.map