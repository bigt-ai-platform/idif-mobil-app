import { UnsafeByteArrayOutputStream } from '../core/UnsafeByteArrayOutputStream';
/**
 * A script element that is either a data push (signature, pubkey, etc) or a non-push (logic, numeric, etc) operation.
 */
export declare class ScriptChunk {
    /** Operation to be executed. Opcodes are defined in {@link ScriptOpCodes}. */
    readonly opcode: number;
    /**
     * For push operations, this is the vector to be pushed on the stack. For {@link ScriptOpCodes#OP_0}, the vector is
     * empty. Null for non-push operations.
     */
    readonly data: Uint8Array | null;
    private startLocationInProgram;
    constructor(opcode: number, data: Uint8Array | null, startLocationInProgram?: number);
    equalsOpCode(opcode: number): boolean;
    /**
     * Returns true if this opcode represents a small number (OP_0 to OP_16, OP_1NEGATE)
     */
    private isSmallNumOpCode;
    /**
     * If this chunk is a single byte of non-pushdata content (could be OP_RESERVED or some invalid Opcode)
     */
    isOpCode(): boolean;
    /**
     * Returns true if this chunk is pushdata content, including the single-byte pushdatas.
     */
    isPushData(): boolean;
    getStartLocationInProgram(): number;
    /** If this chunk is an OP_N opcode returns the equivalent integer value. */
    decodeOpN(): number;
    /**
     * Called on a pushdata chunk, returns true if it uses the smallest possible way (according to BIP62) to push the data.
     */
    isShortestPossiblePushData(): boolean;
    write(stream: UnsafeByteArrayOutputStream): void;
    toString(): string;
    equals(o: any): boolean;
    hashCode(): number;
}
//# sourceMappingURL=ScriptChunk.d.ts.map