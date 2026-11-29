/**
 * Utilities for script operations
 */
export declare class ScriptUtils {
    /**
     * Decodes an OP_N opcode to its numeric value.
     * @param opcode The opcode to decode
     * @returns The numeric value represented by the opcode
     */
    static decodeFromOpN(opcode: number): number;
    /** Maximum allowed size for a script element in bytes */
    static readonly MAX_SCRIPT_ELEMENT_SIZE = 520;
    /**
     * Magic prefix byte for PQ pubkeys on the script stack.
     * 0x05 avoids conflict with SEC1 EC key prefixes (0x02/0x03/0x04).
     */
    static readonly PQ_PUBKEY_PREFIX = 5;
    /** True if the first byte of the pubkey stack item is the PQ prefix. */
    static isPQPubkey(pubkey: Uint8Array): boolean;
    /**
     * Compute a domain-separated hash: SHA-256(domain || base).
     */
    static domainSeparatedHash(base: Uint8Array, domain: string): Uint8Array;
}
//# sourceMappingURL=ScriptUtils.d.ts.map