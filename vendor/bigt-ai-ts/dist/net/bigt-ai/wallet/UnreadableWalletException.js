export class UnreadableWalletException extends Error {
    constructor(message, cause) {
        super(message);
        this.name = "UnreadableWalletException";
        Object.setPrototypeOf(this, UnreadableWalletException.prototype);
        if (cause) {
            this.cause = cause;
        }
    }
}
UnreadableWalletException.BadPassword = class BadPassword extends UnreadableWalletException {
    constructor() {
        super("Password incorrect");
        this.name = "BadPassword";
        Object.setPrototypeOf(this, BadPassword.prototype);
    }
};
UnreadableWalletException.FutureVersion = class FutureVersion extends UnreadableWalletException {
    constructor() {
        super("Unknown wallet version from the future.");
        this.name = "FutureVersion";
        Object.setPrototypeOf(this, FutureVersion.prototype);
    }
};
UnreadableWalletException.WrongNetwork = class WrongNetwork extends UnreadableWalletException {
    constructor() {
        super("Mismatched network ID");
        this.name = "WrongNetwork";
        Object.setPrototypeOf(this, WrongNetwork.prototype);
    }
};
