/**
 * ScriptHelper - Breaks circular dependencies using global registration
 *
 * CRITICAL: This file must NOT have any static imports from:
 * - TransactionInput
 * - TransactionOutput
 * - Script (only type import allowed)
 *
 * The Script class is registered globally by Script.ts when it loads.
 * This ensures the circular dependency is broken because Script is only
 * accessed AFTER all modules have completed their initialization.
 */
import type { Script as ScriptType } from './Script';
/**
 * Register the Script class. Can be called by index.ts to pre-register.
 * Script.ts also self-registers via globalThis.
 */
export declare function registerScriptClass(scriptClass: typeof ScriptType): void;
/**
 * Check if Script class has been registered.
 */
export declare function isScriptRegistered(): boolean;
/**
 * ScriptHelper provides factory methods for creating Script instances
 * without causing circular dependency issues during module initialization.
 *
 * Usage:
 * ```typescript
 * import { ScriptHelper } from '../script/ScriptHelper';
 *
 * // Instead of: new Script(bytes)
 * const script = ScriptHelper.fromBytes(bytes);
 *
 * // Instead of: Script.ALL_VERIFY_FLAGS
 * const flags = ScriptHelper.getAllVerifyFlags();
 * ```
 */
export declare class ScriptHelper {
    /**
     * Create a Script instance from program bytes.
     * This is the safe way to instantiate Script from TransactionOutput/TransactionInput.
     *
     * @param programBytes The script program as bytes
     * @returns A new Script instance
     */
    static fromBytes(programBytes: Uint8Array): ScriptType;
    /**
     * Get the ALL_VERIFY_FLAGS constant from Script namespace.
     *
     * @returns Set of all verification flags
     */
    static getAllVerifyFlags(): Set<any>;
    /**
     * Get the Script class itself for advanced usage.
     * Use sparingly - prefer the factory methods above.
     *
     * @returns The Script class
     */
    static getScriptClass(): typeof ScriptType;
}
//# sourceMappingURL=ScriptHelper.d.ts.map