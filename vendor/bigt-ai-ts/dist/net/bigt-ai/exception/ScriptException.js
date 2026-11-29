import { VerificationException } from './VerificationException.js';
export class ScriptException extends VerificationException {
    constructor(message, cause) {
        super(message, cause);
        this.name = "ScriptException";
        Object.setPrototypeOf(this, ScriptException.prototype);
    }
}
