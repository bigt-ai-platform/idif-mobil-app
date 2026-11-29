export class MnemonicException extends Error {
    constructor(message) {
        super(message);
        this.name = "MnemonicException";
        Object.setPrototypeOf(this, MnemonicException.prototype);
    }
}
MnemonicException.MnemonicLengthException = class MnemonicLengthException extends MnemonicException {
    constructor(message) {
        super(message);
        this.name = "MnemonicLengthException";
        Object.setPrototypeOf(this, MnemonicLengthException.prototype);
    }
};
MnemonicException.MnemonicWordException = class MnemonicWordException extends MnemonicException {
    constructor(word) {
        super(`Word not found in wordlist: ${word}`);
        this.name = "MnemonicWordException";
        Object.setPrototypeOf(this, MnemonicWordException.prototype);
    }
};
MnemonicException.MnemonicChecksumException = class MnemonicChecksumException extends MnemonicException {
    constructor() {
        super("Checksum mismatch");
        this.name = "MnemonicChecksumException";
        Object.setPrototypeOf(this, MnemonicChecksumException.prototype);
    }
};
