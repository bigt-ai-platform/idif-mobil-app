import { StatelessTransactionSigner } from './StatelessTransactionSigner';
import { KeyBag } from '../wallet/KeyBag';
export declare namespace Wallet {
    enum MissingSigsMode {
        USE_OP_ZERO = 0,
        THROW = 1,
        USE_DUMMY_SIG = 2
    }
}
/**
 * This transaction signer resolves missing signatures in accordance with the
 * given {@link net.bigt-ai.wallet.Wallet.MissingSigsMode}. If missingSigsMode
 * is USE_OP_ZERO this signer does nothing assuming missing signatures are
 * already presented in scriptSigs as OP_0. In MissingSigsMode.THROW mode this
 * signer will throw an exception. It would be MissingSignatureException for
 * P2SH or MissingPrivateKeyException for other transaction types.
 */
export declare class MissingSigResolutionSigner extends StatelessTransactionSigner {
    missingSigsMode: Wallet.MissingSigsMode;
    constructor(missingSigsMode?: Wallet.MissingSigsMode | string);
    isReady(): boolean;
    signInputs(propTx: any, keyBag: KeyBag): Promise<boolean>;
}
//# sourceMappingURL=MissingSigResolutionSigner.d.ts.map