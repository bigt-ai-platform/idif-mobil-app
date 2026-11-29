export class PeerException extends Error {
    constructor(message, cause) {
        super(message);
        this.name = "PeerException";
        Object.setPrototypeOf(this, PeerException.prototype);
        if (cause) {
            this.cause = cause;
        }
    }
}
