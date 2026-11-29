export class UTXOProviderException extends Error {
    constructor(message, cause) {
        super(message);
        this.name = "UTXOProviderException";
        Object.setPrototypeOf(this, UTXOProviderException.prototype);
        if (cause) {
            this.cause = cause;
        }
    }
}
