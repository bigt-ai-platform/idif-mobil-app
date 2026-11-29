export class HDDerivationException extends Error {
    constructor(message) {
        super(message);
        this.name = "HDDerivationException";
        Object.setPrototypeOf(this, HDDerivationException.prototype);
    }
}
