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
// Cached Script class reference - populated from globalThis or explicit registration
let _ScriptClass = null;
let _allVerifyFlags = null;
/**
 * Register the Script class. Can be called by index.ts to pre-register.
 * Script.ts also self-registers via globalThis.
 */
export function registerScriptClass(scriptClass) {
    _ScriptClass = scriptClass;
    _allVerifyFlags = scriptClass.ALL_VERIFY_FLAGS;
}
/**
 * Check if Script class has been registered.
 */
export function isScriptRegistered() {
    return _ScriptClass !== null || globalThis.__SCRIPT_CLASS__ !== undefined;
}
/**
 * Get the Script class, checking globalThis if not explicitly registered.
 */
function getScriptClass() {
    if (_ScriptClass === null) {
        // Try to get from globalThis (set by Script.ts when it loads)
        const globalScript = globalThis.__SCRIPT_CLASS__;
        if (globalScript) {
            _ScriptClass = globalScript;
            _allVerifyFlags = globalScript.ALL_VERIFY_FLAGS;
        }
    }
    if (_ScriptClass === null) {
        throw new Error('Script class not yet registered. ' +
            'Make sure to import from the main index.ts entry point, not directly from individual modules.');
    }
    return _ScriptClass;
}
/**
 * ScriptHelper provides factory methods for creating Script instances
 * without causing circular dependency issues during module initialization.
 *
 * Usage:
 * ```typescript
 * import { ScriptHelper } from '../script/ScriptHelper.js';
 *
 * // Instead of: new Script(bytes)
 * const script = ScriptHelper.fromBytes(bytes);
 *
 * // Instead of: Script.ALL_VERIFY_FLAGS
 * const flags = ScriptHelper.getAllVerifyFlags();
 * ```
 */
export class ScriptHelper {
    /**
     * Create a Script instance from program bytes.
     * This is the safe way to instantiate Script from TransactionOutput/TransactionInput.
     *
     * @param programBytes The script program as bytes
     * @returns A new Script instance
     */
    static fromBytes(programBytes) {
        const ScriptClass = getScriptClass();
        return new ScriptClass(programBytes);
    }
    /**
     * Get the ALL_VERIFY_FLAGS constant from Script namespace.
     *
     * @returns Set of all verification flags
     */
    static getAllVerifyFlags() {
        // Make sure Script is loaded and get flags from it
        const ScriptClass = getScriptClass();
        if (_allVerifyFlags === null) {
            _allVerifyFlags = ScriptClass.ALL_VERIFY_FLAGS;
        }
        return _allVerifyFlags;
    }
    /**
     * Get the Script class itself for advanced usage.
     * Use sparingly - prefer the factory methods above.
     *
     * @returns The Script class
     */
    static getScriptClass() {
        return getScriptClass();
    }
}
