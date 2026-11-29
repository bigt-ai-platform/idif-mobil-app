/**
 * These constants are a part of a scriptSig signature on the inputs. They
 * define the details of how a transaction can be redeemed, specifically, they
 * control how the hash of the transaction is calculated.
 */
export declare enum SigHash {
    ALL = 1,
    NONE = 2,
    SINGLE = 3,
    ANYONECANPAY = 128
}
export declare namespace SigHash {
    const value: {
        ALL: number;
        NONE: number;
        SINGLE: number;
        ANYONECANPAY: number;
    };
}
//# sourceMappingURL=SigHash.d.ts.map