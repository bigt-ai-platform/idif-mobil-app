import { PQKey } from '../crypto/pq/PQKey.js';
import { KeyCrypterScrypt } from '../crypto/KeyCrypterScrypt.js';
import { TransactionSigner } from '../signers/TransactionSigner.js';
import { DecryptingKeyBag } from './DecryptingKeyBag.js';
import { MissingSigResolutionSigner } from '../signers/MissingSigResolutionSigner.js';
import { EncryptionType } from '../crypto/EncryptableItem.js';
import { DeterministicKey } from '../crypto/DeterministicKey.js';
import { Mutex } from '../utils/Mutex.js';
export class WalletBase {
    constructor() {
        this.lock = new Mutex();
        this.keyChainGroupLock = new Mutex();
        this.serverURL = null;
        this.fee = true;
        this.version = 0;
        this.signers = [];
    }
    getNetworkParameters() {
        return this.params;
    }
    addTransactionSigner(signer) {
        this.lock.lock();
        try {
            if (signer.isReady()) {
                this.signers.push(signer);
            }
            else {
                throw new Error(`Signer instance is not ready to be added into Wallet: ${signer.constructor.name}`);
            }
        }
        finally {
            this.lock.unlock();
        }
    }
    getTransactionSigners() {
        this.lock.lock();
        try {
            return [...this.signers];
        }
        finally {
            this.lock.unlock();
        }
    }
    removeImportedKey(key) {
        this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.removeImportedKey(key);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    /**
     * Returns the imported PQ keys only (legacy EC keys excluded). Prefer
     * {@link #getAllImportedKeys()} when both key types must be considered.
     */
    getImportedPQKeys() {
        return this.getImportedKeys().filter(k => k instanceof PQKey);
    }
    /**
     * @deprecated Ambiguous name — returns PQ keys only. Use
     *             {@link #getImportedPQKeys()} (PQ only) or
     *             {@link #getAllImportedKeys()} (both key types).
     */
    getImportedKeys() {
        return this.getImportedPQKeys();
    }
    getAllImportedKeys() {
        this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.getImportedKeys();
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    importKey(key) {
        return this.importKeys([key]) === 1;
    }
    importKeys(keys) {
        this.keyChainGroupLock.lock();
        let result;
        try {
            this.checkNoDeterministicKeys(keys);
            result = this.keyChainGroup.importKeys(...keys);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
        return result;
    }
    checkNoDeterministicKeys(keys) {
        for (const key of keys) {
            if (key instanceof DeterministicKey) {
                throw new Error("Cannot import HD keys back into the wallet");
            }
        }
    }
    async importKeysAndEncrypt(keys, password) {
        await this.keyChainGroupLock.lock();
        try {
            const crypter = this.getKeyCrypter();
            if (!crypter) {
                throw new Error("Wallet is not encrypted");
            }
            const aesKey = await crypter.deriveKey(password);
            return this.importKeysAndEncryptWithAesKey(keys, aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    importKeysAndEncryptWithAesKey(keys, aesKey) {
        this.keyChainGroupLock.lock();
        try {
            this.checkNoDeterministicKeys(keys);
            return this.keyChainGroup.importKeysAndEncrypt(keys, aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    async findKeyFromPubHash(pubkeyHash) {
        await this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.findKeyFromPubHash(pubkeyHash);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    async findKeyFromPubKey(pubkey) {
        await this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.findKeyFromPubKey(pubkey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    async findRedeemDataFromScriptHash(payToScriptHash) {
        await this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.findRedeemDataFromScriptHash(payToScriptHash);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    async encrypt(password) {
        await this.keyChainGroupLock.lock();
        try {
            const scrypt = new KeyCrypterScrypt();
            const aesKey = await scrypt.deriveKey(password);
            this.keyChainGroup.encrypt(scrypt, aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    encryptWithKey(keyCrypter, aesKey) {
        this.keyChainGroupLock.lock();
        try {
            this.keyChainGroup.encrypt(keyCrypter, aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    async decrypt(password) {
        await this.keyChainGroupLock.lock();
        try {
            const crypter = this.keyChainGroup.getKeyCrypter();
            if (!crypter) {
                throw new Error("Not encrypted");
            }
            const aesKey = await crypter.deriveKey(password);
            this.keyChainGroup.decrypt(aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    decryptWithKey(aesKey) {
        this.keyChainGroupLock.lock();
        try {
            this.keyChainGroup.decrypt(aesKey);
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    getKeyCrypter() {
        this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.getKeyCrypter();
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    getEncryptionType() {
        this.keyChainGroupLock.lock();
        try {
            const crypter = this.keyChainGroup.getKeyCrypter();
            if (crypter !== null) {
                return crypter.getUnderstoodEncryptionType();
            }
            else {
                return EncryptionType.UNENCRYPTED;
            }
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    isEncrypted() {
        return this.getEncryptionType() !== EncryptionType.UNENCRYPTED;
    }
    async serializeKeyChainGroupToProtobuf() {
        await this.keyChainGroupLock.lock();
        try {
            return this.keyChainGroup.toProtobuf();
        }
        finally {
            this.keyChainGroupLock.unlock();
        }
    }
    saveToFile(temp, destFile) {
        // Not implemented for now
    }
    saveTo(stream) {
        // Not implemented for now
    }
    getParams() {
        return this.params;
    }
    getVersion() {
        return this.version;
    }
    setVersion(version) {
        this.version = version;
    }
    async signTransaction(tx, aesKey, missingSigsMode) {
        await this.lock.lock();
        try {
            const inputs = tx.getInputs();
            const outputs = tx.getOutputs();
            if (inputs.length === 0) {
                throw new Error("Transaction must have inputs");
            }
            // A zero-output tx is valid when it carries data: a prediction-market
            // `create`/`merge` escrows the FULL share supply with no change, and
            // order-cancel / reward txs are output-less by design. The network
            // accepts these; only a data-less tx with no outputs is malformed.
            if (outputs.length === 0 && tx.getData() == null) {
                throw new Error("Transaction must have outputs unless it carries data");
            }
            const maybeDecryptingKeyBag = new DecryptingKeyBag(this, aesKey);
            for (const txIn of inputs) {
                const txOut = txIn.getConnectedOutput();
                if (txOut === null) {
                    continue;
                }
            }
            const proposal = new TransactionSigner.ProposedTransaction(tx);
            for (const signer of this.signers) {
                if (!await signer.signInputs(proposal, maybeDecryptingKeyBag)) {
                    // Remove WalletBase.log usage, fallback to console
                    console.info(`${signer.constructor.name} returned false for the tx`);
                }
            }
            await new MissingSigResolutionSigner(missingSigsMode).signInputs(proposal, maybeDecryptingKeyBag);
        }
        finally {
            this.lock.unlock();
        }
    }
    async signTransactionWithAesKey(tx, aesKey) {
        // Use string literal for missingSigsMode, or pass null/undefined if not used
        await this.signTransaction(tx, aesKey, 'THROW');
    }
    async walletKeys(aesKey) {
        const all = await this.walletKeysAll(aesKey);
        return all.filter(k => k instanceof PQKey);
    }
    /**
     * @deprecated Ambiguous name — returns PQ keys only. Use
     *             {@link #walletPQKeys(KeyParameter)} (PQ only) or
     *             {@link #walletKeysAll(KeyParameter)} (both key types).
     */
    async walletPQKeys(aesKey) {
        return this.walletKeys(aesKey);
    }
    /**
     * Returns all keys in the wallet (both legacy EC and PQ), matching Java
     * WalletBase.walletKeysAll(KeyParameter).
     */
    async walletKeysAll(aesKey) {
        const maybeDecryptingKeyBag = new DecryptingKeyBag(this, aesKey);
        const walletKeys = [];
        for (const key of this.getAllImportedKeys()) {
            const decrypted = await maybeDecryptingKeyBag.maybeDecrypt(key);
            if (decrypted) {
                walletKeys.push(decrypted);
            }
        }
        return walletKeys;
    }
    async walletKeysWithoutAesKey() {
        return await this.walletKeys(null);
    }
    setServerURL(contextRoot) {
        this.serverURL = contextRoot;
    }
    getFee() {
        return this.fee;
    }
    setFee(fee) {
        this.fee = fee;
    }
    getServerURL() {
        if (this.serverURL === null || this.serverURL === undefined) {
            throw new Error("No servers available");
        }
        return this.serverURL;
    }
    getKeyChainGroup() {
        return this.keyChainGroup;
    }
}
WalletBase.SPENTPENDINGTIMEOUT = 120000;
