export class BlockStoreException extends Error {
    constructor(message, cause) {
        super(message);
        this.name = "BlockStoreException";
        Object.setPrototypeOf(this, BlockStoreException.prototype);
        if (cause) {
            this.cause = cause;
        }
    }
}
