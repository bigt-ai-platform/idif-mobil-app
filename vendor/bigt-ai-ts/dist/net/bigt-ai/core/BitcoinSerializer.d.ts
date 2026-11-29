import { MessageSerializer } from './MessageSerializer';
import { NetworkParameters } from '../params/NetworkParameters';
import { Message } from './Message';
import { Block } from './Block';
import { Transaction } from './Transaction';
import { AlertMessage } from './AlertMessage';
import { FilteredBlock } from './FilteredBlock';
import { HeadersMessage } from './HeadersMessage';
export declare class BitcoinPacketHeader {
    /** The largest number of bytes that a header can represent */
    static readonly HEADER_LENGTH: number;
    readonly header: Uint8Array;
    readonly command: string;
    readonly size: number;
    readonly checksum: Uint8Array;
    constructor(inBuffer: Uint8Array, params: NetworkParameters);
}
export declare class BitcoinSerializer extends MessageSerializer<NetworkParameters> {
    private static names;
    private static getNames;
    constructor(params: NetworkParameters, parseRetain: boolean);
    /**
     * Writes message to to the output stream.
     */
    serialize(name: string, message: any, out: any, offset?: number, length?: number, hash?: Uint8Array | null): void;
    /**
     * Writes message to to the output stream.
     */
    serializeMessage(message: Message, out: any): void;
    /**
     * Reads a message from the given Buffer and returns it.
     */
    deserialize(inBuffer: Uint8Array): Message;
    /**
     * Deserialize payload only.  You must provide a header, typically obtained by calling
     * {@link BitcoinSerializer#deserializeHeader}.
     */
    deserializePayload(header: BitcoinPacketHeader, inBuffer: Uint8Array): Message;
    private makeMessage;
    /**
     * Get the network parameters for this serializer.
     */
    getParameters(): NetworkParameters;
    /**
     * Make an alert message from the payload. Extension point for alternative
     * serialization format support.
     */
    makeAlertMessage(payloadBytes: Uint8Array): AlertMessage;
    /**
     * Make a block from the payload. Extension point for alternative
     * serialization format support.
     */
    makeBlock(payloadBytes: Uint8Array): Block;
    /**
     * Make a filtered block from the payload. Extension point for alternative
     * serialization format support.
     */
    makeFilteredBlock(payloadBytes: Uint8Array): FilteredBlock;
    /**
     * Make a headers message from the payload. Extension point for alternative
     * serialization format support.
     */
    makeHeadersMessage(payloadBytes: Uint8Array): HeadersMessage;
    /**
     * Make a transaction from the payload. Extension point for alternative
     * serialization format support.
     */
    makeTransaction(payloadBytes: Uint8Array): Transaction;
    seekPastMagicBytes(inBuffer: Uint8Array): Uint8Array;
    /**
     * Whether the serializer will produce cached mode Messages
     */
    isParseRetainMode(): boolean;
}
//# sourceMappingURL=BitcoinSerializer.d.ts.map