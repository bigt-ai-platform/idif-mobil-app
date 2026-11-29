/**
 * Represents a key parameter for cryptographic operations.
 * Unified interface for both crypto and utils modules.
 */
export class KeyParameter {
    constructor(key) {
        this.key = key;
    }
}
