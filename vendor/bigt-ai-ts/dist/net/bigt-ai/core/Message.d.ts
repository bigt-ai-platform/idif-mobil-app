/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { NetworkParameters } from '../params/NetworkParameters';
import { Sha256Hash } from './Sha256Hash';
import { MessageSerializer } from './MessageSerializer';
interface OutputStream {
    write(b: number | Buffer): void;
    writeBytes(b: Uint8Array, off: number, len: number): void;
}
/**
 * <p>A Message is a data structure that can be serialized/deserialized using the Bitcoin serialization format.
 * Specific types of messages that are used both in the block chain, and on the wire, are derived from this
 * class.</p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export declare abstract class Message {
    static readonly MAX_SIZE: number;
    static readonly UNKNOWN_LENGTH: number;
    protected offset: number;
    protected cursor: number;
    protected length: number;
    protected payload: Uint8Array | null;
    protected recached: boolean;
    protected serializer: MessageSerializer<NetworkParameters> | null;
    protected protocolVersion: number;
    protected params: NetworkParameters | null;
    getLength(): number;
    constructor(params: NetworkParameters);
    protected setValues3(params: NetworkParameters, payload: Uint8Array, offset: number): void;
    protected setValues5(params: NetworkParameters, payload: Uint8Array, offset: number, serializer: MessageSerializer<NetworkParameters>, length: number): void;
    protected abstract parse(): void;
    /**
     * <p>To be called before any change of internal values including any setters. This ensures any cached byte array is
     * removed.<p/>
     * <p>Child messages of this object(e.g. Transactions belonging to a Block) will not have their internal byte caches
     * invalidated unless they are also modified internally.</p>
     */
    protected unCache(): void;
    protected adjustLength(newArraySize: number, adjustment: number): void;
    /**
     * used for unit testing
     */
    isCached(): boolean;
    isRecached(): boolean;
    /**
     * Serialize this message to a byte array that conforms to the bitcoin wire protocol.
     * <br/>
     * This method may return the original byte array used to construct this message if the
     * following conditions are met:
     * <ol>
     * <li>1) The message was parsed from a byte array with parseRetain = true</li>
     * <li>2) The message has not been modified</li>
     * <li>3) The array had an offset of 0 and no surplus bytes</li>
     * </ol>
     *
     * If condition 3 is not met then an copy of the relevant portion of the array will be returned.
     * Otherwise a full serialize will occur. For this reason you should only use this API if you can guarantee you
     * will treat the resulting array as read only.
     *
     * @return a byte array owned by this object, do NOT mutate it.
     */
    bitcoinSerialize(): Uint8Array;
    bitcoinSerialize(stream: OutputStream): void;
    /**
     * Serialize this message to a byte array that conforms to the bitcoin wire protocol.
     * <br/>
     * This method may return the original byte array used to construct this message if the
     * following conditions are met:
     * <ol>
     * <li>1) The message was parsed from a byte array with parseRetain = true</li>
     * <li>2) The message has not been modified</li>
     * <li>3) The array had an offset of 0 and no surplus bytes</li>
     * </ol>
     *
     * If condition 3 is not met then an copy of the relevant portion of the array will be returned.
     * Otherwise a full serialize will occur. For this reason you should only use this API if you can guarantee you
     * will treat the resulting array as read only.
     *
     * @return a byte array owned by this object, do NOT mutate it.
     */
    unsafeBitcoinSerialize(): Uint8Array;
    /**
     * Serializes this message to the provided stream. If you just want the raw bytes use bitcoinSerialize().
     */
    protected bitcoinSerializeToStream(stream: OutputStream): void;
    /**
     * This method is a NOP for all classes except Block and Transaction.  It is only declared in Message
     * so BitcoinSerializer can avoid 2 instanceof checks + a casting.
     */
    getHash(): Sha256Hash;
    /**
     * This returns a correct value by parsing the message.
     */
    getMessageSize(): number;
    protected readUint32(): number;
    protected readInt64(): bigint;
    protected readUint64(): bigint;
    protected readVarInt(): number;
    protected readVarInt1(offset: number): number;
    protected readBytes(length: number): Uint8Array;
    protected readByteArray(): Uint8Array;
    protected readStr(): string;
    protected readHash(): Sha256Hash;
    protected hasMoreBytes(): boolean;
    /** Network parameters this message was created with. */
    getParams(): NetworkParameters | null;
    /**
     * Set the serializer for this message when deserialized by Java.
     */
    private readObject;
}
export {};
//# sourceMappingURL=Message.d.ts.map