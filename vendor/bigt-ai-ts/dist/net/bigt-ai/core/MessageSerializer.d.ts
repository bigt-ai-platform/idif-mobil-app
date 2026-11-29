import { Message } from './Message';
import { Block } from './Block';
import { Transaction } from './Transaction';
import { AlertMessage } from './AlertMessage';
/**
 * Generic interface for classes which serialize/deserialize messages.
 * Implementing classes should be immutable.
 */
export declare abstract class MessageSerializer<T> {
    protected params: T;
    protected parseRetain: boolean;
    constructor(params: T, parseRetain: boolean);
    /**
     * Reads a message from the given ByteBuffer and returns it.
     */
    abstract deserialize(inBuffer: Uint8Array): Message;
    /**
     * Whether the serializer will produce cached mode Messages
     */
    isParseRetainMode(): boolean;
    /**
     * Make an alert message from the payload. Extension point for alternative
     * serialization format support.
     */
    abstract makeAlertMessage(payloadBytes: Uint8Array): AlertMessage;
    /**
     * Make a block from the payload, using an offset of zero and the payload length
     * as block length.
     */
    makeBlock(payloadBytes: Uint8Array): Block;
    /**
     * Make a block from the payload, using an offset of zero and the provided
     * length as block length.
     */
    makeBlock(payloadBytes: Uint8Array, length: number): Block;
    /**
     * Make a block from the payload, using an offset of zero and the provided
     * length as block length. Extension point for alternative serialization format
     * support.
     */
    makeBlock(payloadBytes: Uint8Array, offset: number, length: number): Block;
    /**
     * Make a block from the zipped payload, using an offset of zero and the payload
     * length as block length.
     *
     * @throws IOException
     */
    makeZippedBlock(payloadBytes: Uint8Array): Promise<Block>;
    /**
     * Make a block from the zipped payload, using an offset of zero and the payload
     * length as block length.
     *
     * @throws IOException
     */
    makeZippedBlockStream(inputStream: any): Promise<Block | null>;
    /**
     * Make a transaction from the payload. Extension point for alternative
     * serialization format support.
     *
     * @throws UnsupportedOperationException if this serializer/deserializer does
     *                                       not support deserialization. This can
     *                                       occur either because it's a dummy
     *                                       serializer (i.e. for messages with no
     *                                       network parameters), or because it does
     *                                       not support deserializing transactions.
     */
    abstract makeTransaction(payloadBytes: Uint8Array): Transaction;
    /**
     * Make a transaction from the payload. Extension point for alternative
     * serialization format support.
     *
     * @throws UnsupportedOperationException if this serializer/deserializer does
     *                                       not support deserialization. This can
     *                                       occur either because it's a dummy
     *                                       serializer (i.e. for messages with no
     *                                       network parameters), or because it does
     *                                       not support deserializing transactions.
     */
    makeTransactionFromBytes(payloadBytes: Uint8Array): Transaction;
    makeTransactionFromBytes(payloadBytes: Uint8Array, offset: number): Transaction;
    makeTransactionFromBytes(payloadBytes: Uint8Array): Transaction;
    makeTransactionFromBytes(payloadBytes: Uint8Array, offset: number): Transaction;
    abstract seekPastMagicBytes(inBuffer: Uint8Array): Uint8Array;
    /**
     * Writes message to to the output stream.
     *
     * @throws UnsupportedOperationException if this serializer/deserializer does
     *                                       not support serialization. This can
     *                                       occur either because it's a dummy
     *                                       serializer (i.e. for messages with no
     *                                       network parameters), or because it does
     *                                       not support serializing the given
     *                                       message.
     */
    abstract serialize(name: string, message: any, out: any, offset?: number, length?: number, hash?: Uint8Array | null): void;
    /**
     * Writes message to to the output stream.
     *
     * @throws UnsupportedOperationException if this serializer/deserializer does
     *                                       not support serialization. This can
     *                                       occur either because it's a dummy
     *                                       serializer (i.e. for messages with no
     *                                       network parameters), or because it does
     *                                       not support serializing the given
     *                                       message.
     */
    abstract serializeMessage(message: Message, out: any): void;
}
//# sourceMappingURL=MessageSerializer.d.ts.map