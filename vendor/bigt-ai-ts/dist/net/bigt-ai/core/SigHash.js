/**
 * These constants are a part of a scriptSig signature on the inputs. They
 * define the details of how a transaction can be redeemed, specifically, they
 * control how the hash of the transaction is calculated.
 */
export var SigHash;
(function (SigHash) {
    SigHash[SigHash["ALL"] = 1] = "ALL";
    SigHash[SigHash["NONE"] = 2] = "NONE";
    SigHash[SigHash["SINGLE"] = 3] = "SINGLE";
    SigHash[SigHash["ANYONECANPAY"] = 128] = "ANYONECANPAY";
})(SigHash || (SigHash = {}));
(function (SigHash) {
    SigHash.value = {
        ALL: 1,
        NONE: 2,
        SINGLE: 3,
        ANYONECANPAY: 0x80
    };
})(SigHash || (SigHash = {}));
