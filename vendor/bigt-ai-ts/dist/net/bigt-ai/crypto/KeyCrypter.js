import { KeyParameter } from './IESEngine.js'; // Re-using KeyParameter from IESEngine.ts
export class KeyCrypterException extends Error {
    constructor(message) {
        super(message);
        this.name = "KeyCrypterException";
        Object.setPrototypeOf(this, KeyCrypterException.prototype);
    }
}
export { KeyParameter };
