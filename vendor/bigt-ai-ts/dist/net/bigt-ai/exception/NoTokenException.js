export class NoTokenException extends Error {
    constructor(message) {
        super(message);
        this.name = "NoTokenException";
        Object.setPrototypeOf(this, NoTokenException.prototype);
    }
}
