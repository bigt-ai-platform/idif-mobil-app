/**
 * Copyright 2013 Google Inc.
 * Copyright 2014 Andreas Schildbach
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
export var KeyType;
(function (KeyType) {
    /** Unencrypted - Original bitcoin secp256k1 curve */
    KeyType[KeyType["ORIGINAL"] = 1] = "ORIGINAL";
    /** Encrypted with Scrypt and AES - Original bitcoin secp256k1 curve */
    KeyType[KeyType["ENCRYPTED_SCRYPT_AES"] = 2] = "ENCRYPTED_SCRYPT_AES";
    /**
     * Not really a key, but rather contains the mnemonic phrase for a deterministic key hierarchy in the private_key field.
     * The label and public_key fields are missing. Creation timestamp will exist.
     */
    KeyType[KeyType["DETERMINISTIC_MNEMONIC"] = 3] = "DETERMINISTIC_MNEMONIC";
    /**
     * A key that was derived deterministically. Note that the root seed that created it may NOT be present in the
     * wallet, for the case of watching wallets. A deterministic key may or may not have the private key bytes present.
     * However the public key bytes and the deterministic_key field are guaranteed to exist. In a wallet where there
     * is a path from this key up to a key that has (possibly encrypted) private bytes, it's expected that the private
     * key can be rederived on the fly.
     */
    KeyType[KeyType["DETERMINISTIC_KEY"] = 4] = "DETERMINISTIC_KEY";
})(KeyType || (KeyType = {}));
export var TransactionConfidenceType;
(function (TransactionConfidenceType) {
    // See TransactionConfidence.java for a more thorough explanation of these types.
    TransactionConfidenceType[TransactionConfidenceType["UNKNOWN"] = 0] = "UNKNOWN";
    TransactionConfidenceType[TransactionConfidenceType["BUILDING"] = 1] = "BUILDING";
    TransactionConfidenceType[TransactionConfidenceType["PENDING"] = 2] = "PENDING";
    TransactionConfidenceType[TransactionConfidenceType["NOT_IN_BEST_CHAIN"] = 3] = "NOT_IN_BEST_CHAIN";
    TransactionConfidenceType[TransactionConfidenceType["DEAD"] = 4] = "DEAD";
    TransactionConfidenceType[TransactionConfidenceType["IN_CONFLICT"] = 5] = "IN_CONFLICT";
})(TransactionConfidenceType || (TransactionConfidenceType = {}));
export var TransactionConfidenceSource;
(function (TransactionConfidenceSource) {
    TransactionConfidenceSource[TransactionConfidenceSource["SOURCE_UNKNOWN"] = 0] = "SOURCE_UNKNOWN";
    TransactionConfidenceSource[TransactionConfidenceSource["SOURCE_NETWORK"] = 1] = "SOURCE_NETWORK";
    TransactionConfidenceSource[TransactionConfidenceSource["SOURCE_SELF"] = 2] = "SOURCE_SELF";
})(TransactionConfidenceSource || (TransactionConfidenceSource = {}));
/**
 * This is a bitfield oriented enum, with the following bits:
 *
 * bit 0 - spent
 * bit 1 - appears in alt chain
 * bit 2 - appears in best chain
 * bit 3 - double-spent
 * bit 4 - pending (we would like the tx to go into the best chain)
 *
 * Not all combinations are interesting, just the ones actually used in the enum.
 */
export var TransactionPool;
(function (TransactionPool) {
    TransactionPool[TransactionPool["UNSPENT"] = 4] = "UNSPENT";
    TransactionPool[TransactionPool["SPENT"] = 5] = "SPENT";
    TransactionPool[TransactionPool["INACTIVE"] = 2] = "INACTIVE";
    TransactionPool[TransactionPool["DEAD"] = 10] = "DEAD";
    TransactionPool[TransactionPool["PENDING"] = 16] = "PENDING";
    TransactionPool[TransactionPool["PENDING_INACTIVE"] = 18] = "PENDING_INACTIVE";
})(TransactionPool || (TransactionPool = {}));
export var TransactionPurpose;
(function (TransactionPurpose) {
    // Old wallets or the purpose genuinely is a mystery (e.g. imported from some external source).
    TransactionPurpose[TransactionPurpose["UNKNOWN"] = 0] = "UNKNOWN";
    // Created in response to a user request for payment. This is the normal case.
    TransactionPurpose[TransactionPurpose["USER_PAYMENT"] = 1] = "USER_PAYMENT";
    // Created automatically to move money from rotated keys.
    TransactionPurpose[TransactionPurpose["KEY_ROTATION"] = 2] = "KEY_ROTATION";
    // Stuff used by Lighthouse.
    TransactionPurpose[TransactionPurpose["ASSURANCE_CONTRACT_CLAIM"] = 3] = "ASSURANCE_CONTRACT_CLAIM";
    TransactionPurpose[TransactionPurpose["ASSURANCE_CONTRACT_PLEDGE"] = 4] = "ASSURANCE_CONTRACT_PLEDGE";
    TransactionPurpose[TransactionPurpose["ASSURANCE_CONTRACT_STUB"] = 5] = "ASSURANCE_CONTRACT_STUB";
    // Raise fee, e.g. child-pays-for-parent.
    TransactionPurpose[TransactionPurpose["RAISE_FEE"] = 6] = "RAISE_FEE";
})(TransactionPurpose || (TransactionPurpose = {}));
/**
 * The encryption type of the wallet.
 *
 * The encryption type is UNENCRYPTED for wallets where the wallet does not support encryption - wallets prior to
 * encryption support are grandfathered in as this wallet type.
 * When a wallet is ENCRYPTED_SCRYPT_AES the keys are either encrypted with the wallet password or are unencrypted.
 */
export var WalletEncryptionType;
(function (WalletEncryptionType) {
    WalletEncryptionType[WalletEncryptionType["UNENCRYPTED"] = 1] = "UNENCRYPTED";
    WalletEncryptionType[WalletEncryptionType["ENCRYPTED_SCRYPT_AES"] = 2] = "ENCRYPTED_SCRYPT_AES";
})(WalletEncryptionType || (WalletEncryptionType = {}));
