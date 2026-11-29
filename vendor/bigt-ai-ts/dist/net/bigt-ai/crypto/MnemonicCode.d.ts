/**
 * A MnemonicCode object may be used to convert between binary seed values and
 * lists of words per <a href="https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki">the BIP 39
 * specification</a>
 */
export declare class MnemonicCode {
    private wordList;
    private static readonly BIP39_ENGLISH_RESOURCE_NAME;
    private static readonly BIP39_ENGLISH_SHA256;
    /** UNIX time for when the BIP39 standard was finalised. This can be used as a default seed birthday. */
    static BIP39_STANDARDISATION_TIME_SECS: number;
    private static readonly PBKDF2_ROUNDS;
    static INSTANCE: MnemonicCode;
    constructor();
    /**
     * Gets the word list this code uses.
     */
    getWordList(): string[];
    /**
     * Convert mnemonic word list to seed.
     */
    static toSeed(words: string[], passphrase: string): Promise<Uint8Array>;
    /**
     * Convert mnemonic word list to original entropy value.
     */
    toEntropy(words: string[]): Promise<Uint8Array>;
    /**
     * Convert entropy data to mnemonic word list.
     */
    toMnemonic(entropy: Uint8Array): string[];
    /**
     * Check to see if a mnemonic word list is valid.
     */
    check(words: string[]): Promise<void>;
    private static bytesToBits;
}
//# sourceMappingURL=MnemonicCode.d.ts.map