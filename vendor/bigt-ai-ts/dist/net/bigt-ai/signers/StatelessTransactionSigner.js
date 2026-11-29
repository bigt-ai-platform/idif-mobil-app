/**
 * A signer that doesn't have any state to be serialized.
 */
export class StatelessTransactionSigner {
    deserialize(data) {
    }
    serialize() {
        return new Uint8Array(0);
    }
}
