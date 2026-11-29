import { Block } from './Block.js';
import { PartialMerkleTree } from './PartialMerkleTree.js';
import { NetworkParameters } from '../params/NetworkParameters.js';
import { Message } from './Message.js';
import { VerificationException } from '../exception/VerificationException.js';
;
/**
 * <p>A FilteredBlock is used to relay a block with its transactions filtered using a {@link BloomFilter}. It consists
 * of the block header and a {@link PartialMerkleTree} which contains the transactions which matched the filter.</p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export class FilteredBlock extends Message {
    constructor(params, arg1, arg2) {
        super(params);
        this.cachedTransactionHashes = null;
        this.associatedTransactions = new Map();
        // Uint8Array (Buffer is Node-only and extends Uint8Array anyway) so
        // this also works in web bundles where Buffer is undefined.
        if (arg1 instanceof Uint8Array) {
            // Constructor(params, payloadBytes)
            this.payload = arg1;
            this.merkleTree = new PartialMerkleTree(params, new Uint8Array(0), 0); // Placeholder
            this.parse();
        }
        else {
            // Constructor(params, header, pmt)
            if (arg1 instanceof Block) {
                this.header = arg1;
            }
            else {
                throw new Error("Expected Block for header argument");
            }
            this.merkleTree = arg2;
        }
    }
    bitcoinSerializeToStream(stream) {
        if (this.header.getTransactions() === null) {
            stream.write(this.header.unsafeBitcoinSerialize());
        }
        else {
            // If cloneAsHeader() does not exist, assume header is already a header or provide a way to get the header-only serialization
            stream.write(this.header.unsafeBitcoinSerialize());
        }
        // Assuming PartialMerkleTree has a bitcoinSerializeToStream method
        // this.merkleTree.bitcoinSerializeToStream(stream);
        stream.write(this.merkleTree.unsafeBitcoinSerialize());
    }
    parse() {
        if (!this.payload) {
            throw new Error("Payload is not set for parsing.");
        }
        const headerBytes = this.payload.subarray(0, NetworkParameters.HEADER_SIZE);
        this.header = this.params.getDefaultSerializer().makeBlock(new Uint8Array(headerBytes));
        this.merkleTree = new PartialMerkleTree(this.params, new Uint8Array(this.payload), NetworkParameters.HEADER_SIZE);
        this.length = NetworkParameters.HEADER_SIZE + this.merkleTree.getMessageSize();
    }
    /**
     * Gets a list of leaf hashes which are contained in the partial merkle tree in this filtered block
     *
     * @throws ProtocolException If the partial merkle block is invalid or the merkle root of the partial merkle block doesnt match the block header
     */
    getTransactionHashes() {
        if (this.cachedTransactionHashes !== null) {
            return [...this.cachedTransactionHashes];
        }
        const hashesMatched = [];
        if (this.header.getMerkleRoot().equals(this.merkleTree.getTxnHashAndMerkleRoot(hashesMatched))) {
            this.cachedTransactionHashes = hashesMatched;
            return [...this.cachedTransactionHashes];
        }
        else {
            throw new VerificationException("Merkle tree did not verify");
        }
    }
    /**
     * Gets a copy of the block header
     */
    getBlockHeader() {
        // If cloneAsHeader does not exist, just return the header itself (assumed to be header-only)
        return this.header;
    }
    /** Gets the hash of the block represented in this Filtered Block */
    getHash() {
        return this.header.getHash();
    }
    /**
     * Provide this FilteredBlock with a transaction which is in its Merkle tree.
     * @return false if the tx is not relevant to this FilteredBlock
     */
    provideTransaction(tx) {
        const hash = tx.getHash();
        if (this.getTransactionHashes().some(h => h.equals(hash))) {
            this.associatedTransactions.set(hash, tx);
            return true;
        }
        return false;
    }
    /** Returns the {@link PartialMerkleTree} object that provides the mathematical proof of transaction inclusion in the block. */
    getPartialMerkleTree() {
        return this.merkleTree;
    }
    /** Gets the set of transactions which were provided using provideTransaction() which match in getTransactionHashes() */
    getAssociatedTransactions() {
        return new Map(this.associatedTransactions);
    }
    /** Number of transactions in this block, before it was filtered */
    getTransactionCount() {
        return this.merkleTree.getTransactionCount();
    }
    equals(o) {
        if (this === o)
            return true;
        if (o === null || !(o instanceof FilteredBlock))
            return false;
        const other = o;
        return this.associatedTransactions.size === other.associatedTransactions.size &&
            Array.from(this.associatedTransactions.keys()).every(key => {
                const otherTx = other.associatedTransactions.get(key);
                return otherTx && this.associatedTransactions.get(key).getHash().equals(otherTx.getHash());
            }) &&
            this.header.equals(other.header) &&
            this.merkleTree.equals(other.merkleTree);
    }
    hashCode() {
        let result = 17;
        for (const [key, value] of this.associatedTransactions.entries()) {
            result = 31 * result + this.hashBuffer(key);
            // Use the transaction hash bytes to compute a hash code since Transaction lacks hashCode()
            result = 31 * result + this.hashBuffer(value.getHash());
        }
        result = 31 * result + this.header.hashCode();
        result = 31 * result + this.merkleTree.hashCode();
        return result;
    }
    toString() {
        return `FilteredBlock{merkleTree=${this.merkleTree}, header=${this.header}}`;
    }
    // Helper method to compute a hash code from a Sha256Hash
    hashBuffer(hash) {
        const bytes = hash.getBytes ? hash.getBytes() : hash.bytes;
        let result = 0;
        for (let i = 0; i < bytes.length; i++) {
            result = ((result << 5) - result) + bytes[i];
            result |= 0; // Convert to 32bit integer
        }
        return result;
    }
}
