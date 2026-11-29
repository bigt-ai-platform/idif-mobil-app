import { Gzip } from '../utils/Gzip.js';
;
/**
 * Generic interface for classes which serialize/deserialize messages.
 * Implementing classes should be immutable.
 */
export class MessageSerializer {
    constructor(params, parseRetain) {
        this.params = params;
        this.parseRetain = parseRetain;
    }
    /**
     * Whether the serializer will produce cached mode Messages
     */
    isParseRetainMode() {
        return this.parseRetain;
    }
    makeBlock(...args) {
        if (args.length === 1) {
            return this.makeBlock(args[0], 0, args[0].length);
        }
        else if (args.length === 2) {
            return this.makeBlock(args[0], 0, args[1]);
        }
        else if (args.length === 3) {
            // This method should be implemented by subclasses
            throw new Error("Method not implemented.");
        }
        else {
            throw new Error("Not implemented");
        }
    }
    /**
     * Make a block from the zipped payload, using an offset of zero and the payload
     * length as block length.
     *
     * @throws IOException
     */
    async makeZippedBlock(payloadBytes) {
        // Assuming decompress is not implemented, use a placeholder or implement decompress in Gzip
        const unzippedUint8Array = await Gzip.decompress(payloadBytes);
        const unzipped = new Uint8Array(unzippedUint8Array);
        return this.makeBlock(unzipped, 0, unzipped.length);
    }
    /**
     * Make a block from the zipped payload, using an offset of zero and the payload
     * length as block length.
     *
     * @throws IOException
     */
    async makeZippedBlockStream(inputStream) {
        if (inputStream === null) {
            return null; // Return null if no value available.
        }
        const unzippedUint8Array = await Gzip.decompress(inputStream);
        const unzipped = new Uint8Array(unzippedUint8Array);
        return this.makeBlock(unzipped, 0, unzipped.length);
    }
    makeTransactionFromBytes(...args) {
        if (args.length === 1) {
            return this.makeTransaction(args[0]);
        }
        else if (args.length === 2) {
            return this.makeTransaction(args[0].slice(args[1]));
        }
        else {
            throw new Error("Not implemented");
        }
    }
}
