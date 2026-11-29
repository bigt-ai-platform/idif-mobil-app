import { TransactionSigner } from './TransactionSigner';
/**
 * A signer that doesn't have any state to be serialized.
 */
export declare abstract class StatelessTransactionSigner implements TransactionSigner {
    deserialize(data: Uint8Array): void;
    serialize(): Uint8Array;
    abstract isReady(): boolean;
    abstract signInputs(propTx: any, keyBag: any): Promise<boolean>;
}
//# sourceMappingURL=StatelessTransactionSigner.d.ts.map