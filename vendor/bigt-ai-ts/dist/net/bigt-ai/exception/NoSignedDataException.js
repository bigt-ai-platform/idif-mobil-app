export class NoSignedDataException extends Error {
    constructor(message) {
        super(message);
        this.name = "NoSignedDataException";
        Object.setPrototypeOf(this, NoSignedDataException.prototype);
    }
}
