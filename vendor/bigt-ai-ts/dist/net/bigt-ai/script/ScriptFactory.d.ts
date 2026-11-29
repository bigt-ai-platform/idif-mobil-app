/**
 * ScriptFactory - Factory pattern to break circular dependencies
 *
 * This factory provides lazy instantiation of Script objects to avoid
 * circular dependency issues during module initialization.
 *
 * The circular dependency chain was:
 * Script -> TransactionOutput -> Script (via import)
 * Script -> TransactionInput -> TransactionOutput -> Script
 *
 * By using this factory, TransactionOutput and TransactionInput can
 * create Script instances without directly importing the Script class
 * during module initialization.
 */
import type { Script } from './Script';
/**
 * ScriptFactory - provides methods to create Script instances without direct imports
 */
export declare class ScriptFactory {
    private static scriptClass;
    /**
     * Initialize the factory with the Script class (called during app initialization)
     */
    static initialize(scriptClass: typeof Script): void;
    /**
     * Create a new Script instance from program bytes
     * @param program The script program bytes
     * @returns A new Script instance
     */
    static createScript(program: Uint8Array): Script;
    /**
     * Check if the factory is initialized
     */
    static isInitialized(): boolean;
    /**
     * Get the Script class for advanced usage
     * @throws Error if not initialized
     */
    static getScriptClass(): typeof Script;
}
//# sourceMappingURL=ScriptFactory.d.ts.map