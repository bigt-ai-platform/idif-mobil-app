export class InsufficientMoneyException extends Error {
    constructor(message) {
        super(message);
        this.name = "InsufficientMoneyException";
        Object.setPrototypeOf(this, InsufficientMoneyException.prototype);
    }
}
