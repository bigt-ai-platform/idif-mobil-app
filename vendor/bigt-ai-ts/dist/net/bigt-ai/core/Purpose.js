/**
 * This enum describes the underlying reason the transaction was created. It's
 * useful for rendering wallet GUIs more appropriately.
 */
export var Purpose;
(function (Purpose) {
    /** Used when the purpose of a transaction is genuinely unknown. */
    Purpose[Purpose["UNKNOWN"] = 0] = "UNKNOWN";
    /** Transaction created to satisfy a user payment request. */
    Purpose[Purpose["USER_PAYMENT"] = 1] = "USER_PAYMENT";
    /**
     * Transaction automatically created and broadcast in order to reallocate money
     * from old to new keys.
     */
    Purpose[Purpose["KEY_ROTATION"] = 2] = "KEY_ROTATION";
    /** Transaction that uses up pledges to an assurance contract */
    Purpose[Purpose["ASSURANCE_CONTRACT_CLAIM"] = 3] = "ASSURANCE_CONTRACT_CLAIM";
    /** Transaction that makes a pledge to an assurance contract. */
    Purpose[Purpose["ASSURANCE_CONTRACT_PLEDGE"] = 4] = "ASSURANCE_CONTRACT_PLEDGE";
    /**
     * Send-to-self transaction that exists just to create an output of the right
     * size we can pledge.
     */
    Purpose[Purpose["ASSURANCE_CONTRACT_STUB"] = 5] = "ASSURANCE_CONTRACT_STUB";
    /** Raise fee, e.g. child-pays-for-parent. */
    Purpose[Purpose["RAISE_FEE"] = 6] = "RAISE_FEE";
})(Purpose || (Purpose = {}));
