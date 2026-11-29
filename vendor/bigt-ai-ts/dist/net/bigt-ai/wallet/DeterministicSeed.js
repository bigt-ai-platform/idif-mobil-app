import { MnemonicCode } from '../crypto/MnemonicCode.js';
import { EncryptionType } from '../crypto/EncryptableItem.js';
import { Utils } from '../utils/Utils.js';
/**
 * Holds the seed bytes for the BIP32 deterministic wallet algorithm, inside a
 * {@link DeterministicKeyChain}. The purpose of this wrapper is to simplify the encryption
 * code.
 */
export class DeterministicSeed {
    // Making the constructor public to allow direct instantiation from builders
    constructor(mnemonicCode, seedBytes, encryptedMnemonicCode, encryptedSeed, creationTimeSeconds) {
        this.seedBytes = null;
        this.mnemonicCode = null;
        this.encryptedMnemonicCode = null;
        this.encryptedSeed = null;
        this.creationTimeSeconds = 0;
        this.mnemonicCode = mnemonicCode;
        this.seedBytes = seedBytes;
        this.encryptedMnemonicCode = encryptedMnemonicCode;
        this.encryptedSeed = encryptedSeed;
        this.creationTimeSeconds = creationTimeSeconds;
    }
    static async fromMnemonicAndPassphrase(mnemonicCode, passphrase, creationTimeSeconds) {
        const seedBytes = await MnemonicCode.toSeed(mnemonicCode, passphrase);
        return new DeterministicSeed(mnemonicCode, seedBytes, null, null, creationTimeSeconds);
    }
    static fromMnemonicAndSeed(mnemonicCode, seedBytes, creationTimeSeconds) {
        return new DeterministicSeed(mnemonicCode, seedBytes, null, null, creationTimeSeconds);
    }
    static fromEncrypted(encryptedMnemonic, encryptedSeed, creationTimeSeconds) {
        return new DeterministicSeed(null, null, encryptedMnemonic, encryptedSeed, creationTimeSeconds);
    }
    static async fromEntropy(entropy, passphrase, creationTimeSeconds) {
        if (entropy.length % 4 !== 0)
            throw new Error("entropy size in bits not divisible by 32");
        if (entropy.length * 8 < DeterministicSeed.DEFAULT_SEED_ENTROPY_BITS)
            throw new Error("entropy size too small");
        const mnemonicCode = MnemonicCode.INSTANCE.toMnemonic(entropy);
        const seedBytes = await MnemonicCode.toSeed(mnemonicCode, passphrase);
        return new DeterministicSeed(mnemonicCode, seedBytes, null, null, creationTimeSeconds);
    }
    static async fromRandom(random, bits, passphrase, creationTimeSeconds) {
        const entropy = DeterministicSeed.getEntropy(random, bits);
        const mnemonicCode = MnemonicCode.INSTANCE.toMnemonic(entropy);
        const seedBytes = await MnemonicCode.toSeed(mnemonicCode, passphrase);
        return new DeterministicSeed(mnemonicCode, seedBytes, null, null, creationTimeSeconds);
    }
    static fromMnemonicStringAndSeed(mnemonicString, seedBytes, creationTimeSeconds) {
        const mnemonicCode = DeterministicSeed.decodeMnemonicCode(mnemonicString);
        return new DeterministicSeed(mnemonicCode, seedBytes, null, null, creationTimeSeconds);
    }
    static getEntropy(random, bits) {
        if (bits > DeterministicSeed.MAX_SEED_ENTROPY_BITS)
            throw new Error("requested entropy size too large");
        const seed = new Uint8Array(bits / 8);
        // Use crypto.getRandomValues if available, otherwise fallback to Math.random
        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            crypto.getRandomValues(seed);
        }
        else {
            for (let i = 0; i < seed.length; i++) {
                seed[i] = Math.floor(Math.random() * 256);
            }
        }
        return seed;
    }
    isEncrypted() {
        if (this.mnemonicCode === null && this.encryptedMnemonicCode === null) {
            throw new Error("MnemonicCode and EncryptedMnemonicCode are both null");
        }
        return this.encryptedMnemonicCode !== null;
    }
    toString() {
        const mnemonicStr = this.mnemonicCode ? this.mnemonicCode.join(" ") : "";
        const hexStr = this.toHexString();
        if (this.isEncrypted()) {
            return "DeterministicSeed [encrypted]";
        }
        else {
            return `DeterministicSeed ${hexStr} ${mnemonicStr}`;
        }
    }
    toHexString() {
        return this.seedBytes !== null ? Utils.HEX.encode(this.seedBytes) : null;
    }
    getSecretBytes() {
        return this.getMnemonicAsBytes();
    }
    getSeedBytes() {
        return this.seedBytes;
    }
    getEncryptedData() {
        return this.encryptedMnemonicCode;
    }
    getEncryptionType() {
        return EncryptionType.ENCRYPTED_SCRYPT_AES;
    }
    getEncryptedSeedData() {
        return this.encryptedSeed;
    }
    getCreationTimeSeconds() {
        return this.creationTimeSeconds;
    }
    setCreationTimeSeconds(creationTimeSeconds) {
        this.creationTimeSeconds = creationTimeSeconds;
    }
    async encrypt(keyCrypter, aesKey) {
        if (this.encryptedMnemonicCode !== null)
            throw new Error("Trying to encrypt seed twice");
        if (this.mnemonicCode === null)
            throw new Error("Mnemonic missing so cannot encrypt");
        const encryptedMnemonic = await keyCrypter.encrypt(this.getMnemonicAsBytes(), aesKey);
        const encryptedSeed = await keyCrypter.encrypt(this.seedBytes, aesKey);
        return new DeterministicSeed(null, null, encryptedMnemonic, encryptedSeed, this.creationTimeSeconds);
    }
    getMnemonicAsBytes() {
        return this.mnemonicCode ? new TextEncoder().encode(this.mnemonicCode.join(" ")) : null;
    }
    async decrypt(crypter, passphrase, aesKey) {
        if (!this.isEncrypted())
            throw new Error("Seed is not encrypted");
        if (this.encryptedMnemonicCode === null)
            throw new Error("Encrypted mnemonic code is null");
        const decryptedMnemonic = await crypter.decrypt(this.encryptedMnemonicCode, aesKey);
        const mnemonic = DeterministicSeed.decodeMnemonicCode(decryptedMnemonic);
        const seed = this.encryptedSeed === null ? null : await crypter.decrypt(this.encryptedSeed, aesKey);
        return new DeterministicSeed(mnemonic, seed, null, null, this.creationTimeSeconds);
    }
    equals(o) {
        if (this === o)
            return true;
        if (o === null || !(o instanceof DeterministicSeed))
            return false;
        return this.creationTimeSeconds === o.creationTimeSeconds &&
            (this.encryptedMnemonicCode === o.encryptedMnemonicCode || (this.encryptedMnemonicCode !== null && o.encryptedMnemonicCode !== null && this.encryptedMnemonicCode.equals(o.encryptedMnemonicCode))) &&
            (this.mnemonicCode === o.mnemonicCode || (this.mnemonicCode !== null && o.mnemonicCode !== null && this.mnemonicCode.every((val, i) => val === o.mnemonicCode[i])));
    }
    hashCode() {
        let result = 17;
        result = 31 * result + this.creationTimeSeconds;
        result = 31 * result + (this.encryptedMnemonicCode ? this.encryptedMnemonicCode.hashCode() : 0);
        result = 31 * result + (this.mnemonicCode ? this.mnemonicCode.reduce((acc, val) => acc + val.length, 0) : 0); // Simple hash for array
        return result;
    }
    async check() {
        if (this.mnemonicCode !== null) {
            await MnemonicCode.INSTANCE.check(this.mnemonicCode);
        }
    }
    async getEntropyBytes() {
        if (this.mnemonicCode === null)
            throw new Error("Mnemonic code is null");
        return await MnemonicCode.INSTANCE.toEntropy(this.mnemonicCode);
    }
    getMnemonicCode() {
        return this.mnemonicCode;
    }
    static decodeMnemonicCode(mnemonicCode) {
        const mnemonicString = typeof mnemonicCode === 'string' ? mnemonicCode : new TextDecoder('utf-8').decode(mnemonicCode);
        return mnemonicString.split(" ");
    }
}
DeterministicSeed.DEFAULT_SEED_ENTROPY_BITS = 128;
DeterministicSeed.MAX_SEED_ENTROPY_BITS = 512;
