/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { ChildNumber } from './ChildNumber';
import { DeterministicKey } from './DeterministicKey';
/**
 * Implementation of the <a href="https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki">BIP 32</a>
 * deterministic wallet child key generation algorithm.
 */
export declare class HDKeyDerivation {
    private static bufferToHex;
    private static bigIntToBytes;
    private static randomBytes;
    private static readonly RAND_INT;
    private constructor();
    /**
     * Child derivation may fail (although with extremely low probability); in such case it is re-attempted.
     * This is the maximum number of re-attempts (to avoid an infinite loop in case of bugs etc.).
     */
    static readonly MAX_CHILD_DERIVATION_ATTEMPTS: number;
    /**
     * Generates a new deterministic key from the given seed, which can be any arbitrary byte array.
     *
     * @throws HDDerivationException if generated master key is invalid (private key 0 or >= n).
     * @throws Error if the seed is less than 8 bytes and could be brute forced.
     */
    static createMasterPrivateKey(seed: Uint8Array): DeterministicKey;
    /**
     * @throws HDDerivationException if privKeyBytes is invalid (0 or >= n).
     */
    static createMasterPrivKeyFromBytes(privKeyBytes: Uint8Array, chainCode: Uint8Array): DeterministicKey;
    static createMasterPubKeyFromBytes(pubKeyBytes: Uint8Array, chainCode: Uint8Array): DeterministicKey;
    /**
     * Derives a key given the "extended" child number.
     */
    static deriveChildKey(parent: DeterministicKey, childNumber: number | ChildNumber): DeterministicKey;
    /**
     * Derives a key of the "extended" child number, ie. with the 0x80000000 bit specifying whether to use
     * hardened derivation or not. If derivation fails, tries a next child.
     */
    static deriveThisOrNextChildKey(parent: DeterministicKey, childNumber: number): DeterministicKey;
    private static deriveChildKeyImpl;
    static deriveChildKeyBytesFromPrivate(parent: DeterministicKey, childNumber: ChildNumber): RawKeyBytes;
    static deriveChildKeyBytesFromPublic(parent: DeterministicKey, childNumber: ChildNumber, mode: PublicDeriveMode): RawKeyBytes;
    private static assertNonZero;
    private static assertNonInfinity;
    private static assertLessThanN;
}
export declare enum PublicDeriveMode {
    NORMAL = 0,
    WITH_INVERSION = 1
}
export declare class RawKeyBytes {
    readonly keyBytes: Uint8Array;
    readonly chainCode: Uint8Array;
    constructor(keyBytes: Uint8Array, chainCode: Uint8Array);
}
//# sourceMappingURL=HDKeyDerivation.d.ts.map