/*******************************************************************************
*  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { Monetary } from '../core/Monetary';
import { Coin } from '../core/Coin';
export declare enum RoundingMode {
    UP = "UP",
    DOWN = "DOWN",
    CEILING = "CEILING",
    FLOOR = "FLOOR",
    HALF_UP = "HALF_UP",
    HALF_DOWN = "HALF_DOWN",
    HALF_EVEN = "HALF_EVEN",
    UNNECESSARY = "UNNECESSARY"
}
/**
 * Robust utility for formatting and parsing coin values to and from human readable form.
 * Handles all edge cases including very small values, precise rounding, and trailing zeros.
 */
export declare class MonetaryFormat {
    /** Standard format for fiat amounts. */
    static readonly FIAT: MonetaryFormat;
    private negativeSign;
    private positiveSign;
    private zeroDigit;
    private decimalMark;
    private minDecimals;
    private decimalGroups;
    private shift;
    private roundingMode;
    private codes;
    private codeSeparator;
    private codePrefixed;
    withNegativeSign(negativeSign: string): MonetaryFormat;
    withPositiveSign(positiveSign: string): MonetaryFormat;
    withZeroDigit(zeroDigit: string): MonetaryFormat;
    withDecimalMark(decimalMark: string): MonetaryFormat;
    withMinDecimals(minDecimals: number): MonetaryFormat;
    withOptionalDecimals(...groups: number[]): MonetaryFormat;
    withShift(shift: number): MonetaryFormat;
    withRoundingMode(roundingMode: RoundingMode): MonetaryFormat;
    withNoCode(): MonetaryFormat;
    withCode(codeShift: number, code: string): MonetaryFormat;
    withCodeSeparator(codeSeparator: string): MonetaryFormat;
    withPrefixCode(): MonetaryFormat;
    withPostfixCode(): MonetaryFormat;
    format(monetary: Monetary, decimals?: number): string;
    formatValue(value: bigint, decimal: number): string;
    parseValue(str: string, smallestUnitExponent: number): bigint;
    parse(str: string): Coin;
    parseWithToken(str: string, tokenid: Uint8Array, decimal: number): Coin;
    private clone;
    private applyDecimalGroups;
    private getCode;
}
//# sourceMappingURL=MonetaryFormat.d.ts.map