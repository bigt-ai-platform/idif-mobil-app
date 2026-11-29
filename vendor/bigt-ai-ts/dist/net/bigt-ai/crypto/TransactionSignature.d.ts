import { ECDSASignature } from '../core/ECDSASignature';
import { SigHash } from '../core/SigHash';
/**
 * A TransactionSignature wraps an {@link net.bigt-ai.core.ECKey.ECDSASignature} and adds methods for handling
 * the additional SIGHASH mode byte that is used.
 */
export declare class TransactionSignature extends ECDSASignature {
    /**
     * A byte that controls which parts of a transaction are signed. This is exposed because signatures
     * parsed off the wire may have sighash flags that aren't "normal" serializations of the enum values.
     * Because Bitcoin Core works via bit testing, we must not lose the exact value when round-tripping
     * otherwise we'll fail to verify signature hashes.
     */
    readonly sighashFlags: number;
    /** Constructs a signature with the given components and SIGHASH_ALL. */
    constructor(r: bigint, s: bigint);
    /** Constructs a signature with the given components and raw sighash flag bytes (needed for rule compatibility). */
    constructor(r: bigint, s: bigint, sighashFlags: number);
    /** Constructs a transaction signature based on the ECDSA signature. */
    constructor(signature: ECDSASignature, mode: SigHash, anyoneCanPay: boolean);
    /**
     * Returns a dummy invalid signature whose R/S values are set such that they will take up the same number of
     * encoded bytes as a real signature. This can be useful when you want to fill out a transaction to be of the
     * right size (e.g. for fee calculations) but don't have the requisite signing key yet and will fill out the
     * real signature later.
     */
    static dummy(): TransactionSignature;
    /** Calculates the byte used in the protocol to represent the combination of mode and anyoneCanPay. */
    static calcSigHashValue(mode: SigHash, anyoneCanPay: boolean): number;
    /**
     * Returns true if the given signature is has canonical encoding, and will thus be accepted as standard by
     * Bitcoin Core. DER and the SIGHASH encoding allow for quite some flexibility in how the same structures
     * are encoded, and this can open up novel attacks in which a man in the middle takes a transaction and then
     * changes its signature such that the transaction hash is different but it's still valid. This can confuse wallets
     * and generally violates people's mental model of how Bitcoin should work, thus, non-canonical signatures are now
     * not relayed by default.
     */
    static isEncodingCanonical(signature: Uint8Array): boolean;
    anyoneCanPay(): boolean;
    sigHashMode(): SigHash;
    /** What we get back from the signer are the two components of a signature, r and s. To get a flat byte stream
     * of the type used by Bitcoin we have to encode them using DER encoding, which is just a way to pack the two
     * components into a structure, and then we append a byte to the end for the sighash flags.
     */
    encodeToBitcoin(): Uint8Array;
    toCanonicalised(): TransactionSignature;
    /**
     * Returns a decoded signature.
     *
     * @param bytes The signature bytes.
     * @param requireCanonicalEncoding if the encoding of the signature must
     * be canonical.
     * @param requireCanonicalSValue if the S-value must be canonical (below half
     * the order of the curve).
     * @throws VerificationException if the signature is invalid or unparseable in some way.
     */
    static decodeFromBitcoin(bytes: Uint8Array, requireCanonicalEncoding: boolean, requireCanonicalSValue: boolean): TransactionSignature;
}
//# sourceMappingURL=TransactionSignature.d.ts.map