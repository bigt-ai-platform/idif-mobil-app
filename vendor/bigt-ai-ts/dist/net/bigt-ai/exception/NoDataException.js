export class NoDataException extends Error {
    constructor(message) {
        super(message);
        this.name = "NoDataException";
        Object.setPrototypeOf(this, NoDataException.prototype);
    }
}
