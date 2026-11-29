/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
import { Message } from './Message';
import { NetworkParameters } from '../params/NetworkParameters';
/**
 * <p>Represents a Message type that can be contained within another Message.  ChildMessages that have a cached
 * backing byte array need to invalidate their parent's caches as well as their own if they are modified.</p>
 *
 * <p>Instances of this class are not safe for use by multiple threads.</p>
 */
export declare abstract class ChildMessage extends Message {
    protected parent: Message | null;
    constructor(params: NetworkParameters);
    setParent(parent: Message | null): void;
    protected unCache(): void;
    protected adjustLength(adjustment: number): void;
    protected adjustLength(newArraySize: number, adjustment: number): void;
}
//# sourceMappingURL=ChildMessage.d.ts.map