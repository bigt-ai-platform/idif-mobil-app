export class NoBlockException extends Error {
    constructor(message) {
        super(message);
        this.name = "NoBlockException";
        Object.setPrototypeOf(this, NoBlockException.prototype);
    }
}
