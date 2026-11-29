import { MonetaryFormat } from "../utils/MonetaryFormat";
/**
 * Factory class for Coin constants to avoid circular dependency issues
 * during module initialization due to static initialization order.
 *
 * Note: This implementation now uses its own implementations to avoid
 * circular dependencies.
 */
export declare class CoinConstants {
    private static readonly DEFAULT_TOKEN_ID;
    private static _ZERO;
    private static _COIN;
    private static _SATOSHI;
    private static _NEGATIVE_SATOSHI;
    private static _FEE_DEFAULT;
    static get ZERO(): any;
    static get COIN(): any;
    static get SATOSHI(): any;
    static get NEGATIVE_SATOSHI(): any;
    static get FEE_DEFAULT(): any;
    private static createCoin;
    private static arraysEqual;
    static get FIAT(): MonetaryFormat;
    /**
     * Resets all cached constants (useful for testing)
     */
    static reset(): void;
    /**
     * Creates a standard Coin value with appropriate token ID
     * @deprecated Use Coin.valueOf directly instead
     */
    static createStandardCoin(satoshis: bigint): any;
    /**
     * Method to set the Coin class reference after both modules are loaded
     * This should be called after modules are fully loaded to avoid circular dependency
     * @private
     */
    static _setCoinReference(CoinClass: any): void;
    /**
     * Creates a proper Coin instance when possible, or falls back to plain object
     */
    private static createCoinProperly;
}
export default CoinConstants;
//# sourceMappingURL=CoinConstants.d.ts.map