import { ScriptChunk } from './ScriptChunk.js';
/**
 * Module containing standard script chunks to avoid circular dependency initialization issues.
 */
export declare class StandardScriptChunks {
    private static _standardTransactionScriptChunks;
    /**
     * Lazy initialization of standard transaction script chunks to avoid circular dependency issues during module loading.
     */
    static get STANDARD_TRANSACTION_SCRIPT_CHUNKS(): ScriptChunk[];
}
//# sourceMappingURL=StandardScriptChunks.d.ts.map