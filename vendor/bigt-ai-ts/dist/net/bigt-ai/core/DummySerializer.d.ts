import { MessageSerializer } from './MessageSerializer';
import { Message } from './Message';
import { Block } from './Block';
import { Transaction } from './Transaction';
import { AlertMessage } from './AlertMessage';
import { BloomFilter } from './BloomFilter';
/**
 * Dummy serializer used ONLY for objects which do not have network parameters
 * set.
 */
export declare class DummySerializer extends MessageSerializer<null> {
    serializeMessage(message: Message, out: any): void;
    static readonly DEFAULT: DummySerializer;
    private static readonly DEFAULT_EXCEPTION_MESSAGE;
    constructor();
    deserialize(inBuffer: Uint8Array): Message;
    makeAlertMessage(payloadBytes: Uint8Array): AlertMessage;
    makeBlock(payloadBytes: Uint8Array): Block;
    makeBlock(payloadBytes: Uint8Array, length: number): Block;
    makeBlock(payloadBytes: Uint8Array, offset: number, length: number): Block;
    makeBloomFilter(payloadBytes: Uint8Array): BloomFilter;
    makeTransaction(payloadBytes: Uint8Array, offset?: number, length?: number, hash?: Uint8Array | null): Transaction;
    seekPastMagicBytes(inBuffer: Uint8Array): Uint8Array;
    serialize(message: Message): Uint8Array;
    serialize(name: string, message: Uint8Array): Uint8Array;
}
//# sourceMappingURL=DummySerializer.d.ts.map