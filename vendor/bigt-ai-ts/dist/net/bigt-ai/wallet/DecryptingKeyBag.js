import { RedeemData } from './RedeemData.js';
/**
 * A DecryptingKeyBag filters a pre-existing key bag, decrypting keys as they are requested using the provided
 * AES key. If the keys are encrypted and no AES key provided, {@link net.bigt-ai.core.PQKey.KeyIsEncryptedException}
 * will be thrown.
 */
export class DecryptingKeyBag {
    constructor(target, aesKey) {
        this.target = target;
        this.aesKey = aesKey;
    }
    async maybeDecrypt(key) {
        if (key === null) {
            return null;
        }
        else if (key.isEncrypted()) {
            if (this.aesKey === null) {
                throw new Error("KeyIsEncryptedException: Key is encrypted but no AES key provided.");
            }
            // Use the key's crypter if available, otherwise use default implementation
            const crypter = key.getKeyCrypter?.() || null;
            if (crypter) {
                return await key.decrypt(crypter, this.aesKey);
            }
            return await key.decrypt(this.aesKey);
        }
        else {
            return key;
        }
    }
    async maybeDecryptRedeemData(redeemData) {
        if (redeemData === null)
            return null;
        const decryptedKeys = [];
        for (const key of redeemData.keys) {
            const decryptedKey = await this.maybeDecrypt(key);
            if (decryptedKey) {
                decryptedKeys.push(decryptedKey);
            }
        }
        return RedeemData.of(decryptedKeys, redeemData.redeemScript);
    }
    async findKeyFromPubHash(pubkeyHash) {
        const key = await this.target.findKeyFromPubHash(pubkeyHash);
        return await this.maybeDecrypt(key);
    }
    async findKeyFromPubKey(pubkey) {
        const key = await this.target.findKeyFromPubKey(pubkey);
        return await this.maybeDecrypt(key);
    }
    async findRedeemDataFromScriptHash(scriptHash) {
        const data = await this.target.findRedeemDataFromScriptHash(scriptHash);
        return await this.maybeDecryptRedeemData(data);
    }
}
