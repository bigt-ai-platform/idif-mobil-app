import { MessageSerializer } from './MessageSerializer.js';
;
/**
 * Dummy serializer used ONLY for objects which do not have network parameters
 * set.
 */
export class DummySerializer extends MessageSerializer {
    serializeMessage(message, out) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    constructor() {
        super(null, false); // Pass null for params and false for parseRetain as it's a dummy
    }
    deserialize(inBuffer) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    makeAlertMessage(payloadBytes) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    makeBlock(payloadBytes, arg2, arg3) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    makeBloomFilter(payloadBytes) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    makeTransaction(payloadBytes, offset = 0, length = payloadBytes.length, hash = null) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    seekPastMagicBytes(inBuffer) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
    serialize(...args) {
        throw new Error(DummySerializer.DEFAULT_EXCEPTION_MESSAGE);
    }
}
DummySerializer.DEFAULT = new DummySerializer();
DummySerializer.DEFAULT_EXCEPTION_MESSAGE = "Dummy serializer cannot serialize/deserialize objects as it does not know which network they belong to.";
