import { StatelessTransactionSigner } from './StatelessTransactionSigner';
import { Sha256Hash } from '../core/Sha256Hash';
import { PQKey } from '../crypto/pq/PQKey';
import { KeyBag } from '../wallet/KeyBag';
import { ChildNumber } from '../crypto/ChildNumber';
import { SignatureBundle } from '../crypto/pq/SignatureBundle';
/**
 * <p>This signer may be used as a template for creating custom multisig transaction signers.</p>
 * <p>
 * Concrete implementations have to implement {@link #getSignature(net.bigt-ai.core.Sha256Hash, java.util.List)}
 * method returning a signature and a public key of the keypair used to created that signature.
 * It's up to custom implementation where to locate signatures: it may be a network connection,
 * some local API or something else.
 * </p>
 */
export declare abstract class CustomTransactionSigner extends StatelessTransactionSigner {
    isReady(): boolean;
    signInputs(propTx: any, keyBag: KeyBag): Promise<boolean>;
    protected abstract getSignature(sighash: Sha256Hash, derivationPath: ChildNumber[]): CustomTransactionSigner.SignatureAndKey;
}
export declare namespace CustomTransactionSigner {
    class SignatureAndKey {
        readonly sig: SignatureBundle;
        readonly pubKey: PQKey;
        constructor(sig: SignatureBundle, pubKey: PQKey);
    }
}
//# sourceMappingURL=CustomTransactionSigner.d.ts.map