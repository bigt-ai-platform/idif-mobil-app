import { SHA256Digest } from "./SHA256Digest.js";
export class MessageDigestFactory {
    static getInstance(algorithm) {
        switch (algorithm.toUpperCase()) {
            case "SHA-256":
            case "SHA256":
                return SHA256Digest.getInstance(algorithm);
            // Add more cases for other algorithms as needed
            default:
                throw new Error(`Unsupported algorithm: ${algorithm}`);
        }
    }
    static from(algorithm) {
        return MessageDigestFactory.getInstance(algorithm);
    }
}
