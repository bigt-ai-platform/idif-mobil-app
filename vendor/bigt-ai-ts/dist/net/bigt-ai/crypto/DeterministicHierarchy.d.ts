/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { ChildNumber } from './ChildNumber';
import { DeterministicKey } from './DeterministicKey';
/**
 * <p>A DeterministicHierarchy calculates and keeps a whole tree (hierarchy) of keys originating from a single
 * root key. This implements part of the BIP 32 specification. A deterministic key tree is useful because
 * Bitcoin's privacy system require new keys to be created for each transaction, but managing all these
 * keys quickly becomes unwieldy. In particular it becomes hard to back up and distribute them. By having
 * a way to derive random-looking but deterministic keys we can make wallet backup simpler and gain the
 * ability to hand out {@link DeterministicKey}s to other people who can then create new addresses
 * on the fly, without having to contact us.</p>
 *
 * <p>The hierarchy is started from a single root key, and a location in the tree is given by a path which
 * is a list of {@link ChildNumber}s.</p>
 */
export declare class DeterministicHierarchy {
    private readonly keys;
    private readonly rootPath;
    private readonly lastChildNumbers;
    private readonly pathMap;
    static readonly BIP32_STANDARDISATION_TIME_SECS = 1369267200;
    /**
     * Constructs a new hierarchy rooted at the given key. Note that this does not have to be the top of the tree.
     * You can construct a DeterministicHierarchy for a subtree of a larger tree that you may not own.
     */
    constructor(rootKey: DeterministicKey);
    /**
     * Inserts a key into the heirarchy. Used during deserialization: you normally don't need this. Keys must be
     * inserted in order.
     */
    putKey(key: DeterministicKey): void;
    /**
     * Returns a key for the given path, optionally creating it.
     *
     * @param path the path to the key
     * @param relativePath whether the path is relative to the root path
     * @param create whether the key corresponding to path should be created (with any necessary ancestors) if it doesn't exist already
     * @return next newly created key using the child derivation function
     * @throws IllegalArgumentException if create is false and the path was not found.
     */
    get(path: ChildNumber[], relativePath: boolean, create: boolean): DeterministicKey;
    /**
     * Extends the tree by calculating the next key that hangs off the given parent path. For example, if you pass a
     * path of 1/2 here and there are already keys 1/2/1 and 1/2/2 then it will derive 1/2/3.
     *
     * @param parentPath the path to the parent
     * @param relative whether the path is relative to the root path
     * @param createParent whether the parent corresponding to path should be created (with any necessary ancestors) if it doesn't exist already
     * @param privateDerivation whether to use private or public derivation
     * @return next newly created key using the child derivation funtcion
     * @throws IllegalArgumentException if the parent doesn't exist and createParent is false.
     */
    deriveNextChild(parentPath: ChildNumber[], relative: boolean, createParent: boolean, privateDerivation: boolean): DeterministicKey;
    private getNextChildNumberToDerive;
    getNumChildren(path: ChildNumber[]): number;
    /**
     * Extends the tree by calculating the requested child for the given path. For example, to get the key at position
     * 1/2/3 you would pass 1/2 as the parent path and 3 as the child number.
     *
     * @param parentPath the path to the parent
     * @param relative whether the path is relative to the root path
     * @param createParent whether the parent corresponding to path should be created (with any necessary ancestors) if it doesn't exist already
     * @return the requested key.
     * @throws IllegalArgumentException if the parent doesn't exist and createParent is false.
     */
    deriveChildFromPath(parentPath: ChildNumber[], relative: boolean, createParent: boolean, createChildNumber: ChildNumber): DeterministicKey;
    private deriveChild;
    /**
     * Returns the root key that the {@link DeterministicHierarchy} was created with.
     */
    getRootKey(): DeterministicKey;
}
//# sourceMappingURL=DeterministicHierarchy.d.ts.map