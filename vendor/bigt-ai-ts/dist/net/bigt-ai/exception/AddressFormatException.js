export class AddressFormatException extends Error {
    constructor(message) {
        super(message);
        this.name = "AddressFormatException";
        Object.setPrototypeOf(this, AddressFormatException.prototype);
    }
}
