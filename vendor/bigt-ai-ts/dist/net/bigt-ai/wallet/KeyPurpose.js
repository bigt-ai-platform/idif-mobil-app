/**
 * <p>This enum is used to describe the purpose of a key in a key chain. It can be used to know how to retrieve
 * keys from a key chain, and also to signal to the wallet what a key is for when a key is added.
 * </p>
 */
export var KeyPurpose;
(function (KeyPurpose) {
    /** For normal receiving of payments. */
    KeyPurpose[KeyPurpose["RECEIVE_FUNDS"] = 0] = "RECEIVE_FUNDS";
    /** For change from payments you sent. */
    KeyPurpose[KeyPurpose["CHANGE"] = 1] = "CHANGE";
    /** For authenticating something; not yet used. */
    KeyPurpose[KeyPurpose["AUTHENTICATION"] = 2] = "AUTHENTICATION";
    /** For refunding payments, e.g. when a broadcast transaction is not confirmed. */
    KeyPurpose[KeyPurpose["REFUND"] = 3] = "REFUND";
    /** For keys that are not part of a BIP44 keychain. */
    KeyPurpose[KeyPurpose["USER_DEFINED"] = 4] = "USER_DEFINED";
})(KeyPurpose || (KeyPurpose = {}));
