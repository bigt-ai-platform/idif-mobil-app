import { Message } from './Message';
import { Block } from './Block';
import { NetworkParameters } from '../params/NetworkParameters';
/**
 * <p>A protocol message that contains a repeated series of block headers, sent in response to the "getheaders" command.
 * This is useful when you want to traverse the chain but know you don't care about the block contents, for example,
 * because you have a freshly created wallet with no keys.</p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export declare class HeadersMessage extends Message {
    static readonly MAX_HEADERS = 2000;
    private blockHeaders;
    constructor(params: NetworkParameters, payload: Uint8Array);
    constructor(params: NetworkParameters, headers: Block[]);
    bitcoinSerializeToStream(stream: any): void;
    protected parse(): void;
    getBlockHeaders(): Block[];
}
//# sourceMappingURL=HeadersMessage.d.ts.map