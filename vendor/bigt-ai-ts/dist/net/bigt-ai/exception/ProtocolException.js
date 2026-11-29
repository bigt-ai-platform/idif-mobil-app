import { VerificationException } from './VerificationException.js';
export class ProtocolException extends VerificationException {
    constructor(message, cause) {
        super(message, cause);
        this.name = "ProtocolException";
        Object.setPrototypeOf(this, ProtocolException.prototype);
    }
}
