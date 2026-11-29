export declare class ECDSASignature {
    r: bigint;
    s: bigint;
    /**
     * Constructs a signature with the given components. Does NOT automatically canonicalise the signature.
     */
    constructor(r: bigint, s: bigint);
    /**
     * Returns true if the S component is "low", that means it is below HALF_CURVE_ORDER. See
     * <a href="https://github.com/bitcoin/bips/blob/master/bip-0062.mediawiki#Low_S_values_in_signatures">BIP62</a>.
     */
    isCanonical(): boolean;
    /**
     * Will automatically adjust the S component to be less than or equal to half the curve order, if necessary.
     * This is required because for every signature (r,s) the signature (r, -s (mod N)) is a valid signature of
     * the same message. However, we dislike the ability to modify the bits of a Bitcoin transaction after it's
     * been signed, as that violates various assumed invariants. Thus in future only one of those forms will be
     * considered legal and the other will be banned.
     */
    toCanonicalised(): ECDSASignature;
    /**
     * DER is an international standard for serializing data structures which is widely used in cryptography.
     * It's somewhat like protocol buffers but less convenient. This method returns a standard DER encoding
     * of the signature, as recognized by OpenSSL and other libraries.
     */
    encodeToDER(): Uint8Array;
    /**
     * Alias for encodeToDER for compatibility with TransactionSignature
     */
    encodeDER(): Uint8Array;
    /**
     * Strict BIP-66 DER encoding implementation (for compatibility with crypto version)
     */
    encodeDERStrict(): Uint8Array;
    /**
     * Convert a BigInteger to its DER integer representation following strict DER rules:
     * - If the value has the high bit set (>= 0x80), prepend 0x00 to indicate positive
     * - Ensure minimal encoding (no unnecessary leading 0x00)
     */
    private toDERInteger;
    /**
     * Returns the signature as a Buffer in compact format (r, s concatenated, 64 bytes).
     */
    toCompact(): Uint8Array;
    /**
     * Returns the signature as a hex string (DER encoded).
     */
    toHexDER(): string;
    /**
     * Returns the signature as a hex string (compact format).
     */
    toHexCompact(): string;
    /**
     * Parse a DER-encoded signature Buffer into an ECDSASignature.
     * This is a strict implementation that follows Bitcoin's BIP-66.
     */
    static decodeDER(buffer: Uint8Array): ECDSASignature;
    /**
     * Alternative DER decoder using asn1js (for compatibility with existing functionality)
     */
    static decodeFromDER(bytes: Uint8Array): ECDSASignature;
    /**
     * Recover public key from signature and message hash
     */
    recoverPublicKey(messageHash: Uint8Array, recoveryId: number): Uint8Array;
    equals(o: any): boolean;
    hashCode(): number;
}
//# sourceMappingURL=ECDSASignature.d.ts.map