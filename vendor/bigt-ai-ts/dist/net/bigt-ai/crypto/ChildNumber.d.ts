/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
export declare class ChildNumber {
    /**
     * The bit that's set in the child number to indicate whether this key is "hardened". Given a hardened key, it is
     * not possible to derive a child public key if you know only the hardened public key. With a non-hardened key this
     * is possible, so you can derive trees of public keys given only a public parent, but the downside is that it's
     * possible to leak private keys if you disclose a parent public key and a child private key (elliptic curve maths
     * allows you to work upwards).
     */
    static readonly HARDENED_BIT = 2147483648;
    static readonly ZERO: ChildNumber;
    static readonly ONE: ChildNumber;
    static readonly ZERO_HARDENED: ChildNumber;
    /** Integer i as per BIP 32 spec, including the MSB denoting derivation type (0 = public, 1 = private) **/
    private readonly i;
    constructor(childNumber: number, isHardened?: boolean);
    /** Returns the uint32 encoded form of the path element, including the most significant bit. */
    getI(): number;
    isHardened(): boolean;
    private static hasHardenedBit;
    /** Returns the child number without the hardening bit set (i.e. index in that part of the tree). */
    num(): number;
    toString(): string;
    equals(o: any): boolean;
    hashCode(): number;
    compareTo(other: ChildNumber): number;
}
//# sourceMappingURL=ChildNumber.d.ts.map