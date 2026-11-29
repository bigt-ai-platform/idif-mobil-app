import { KeyBundle } from './KeyBundle';
import { SignatureBundle } from './SignatureBundle';
import { Sha256Hash } from '../../core/Sha256Hash';
import { BcPQSignatureProvider } from './PQSignatureProvider';
export declare class PQScriptUtils {
    static readonly PQ_PUBKEY_PREFIX = 5;
    private static provider;
    private static readonly verifyCache;
    private static readonly VERIFY_CACHE_MAX;
    static setProvider(p: BcPQSignatureProvider): void;
    static getProvider(): BcPQSignatureProvider;
    static isPQPubkey(pubkey: Uint8Array | null): boolean;
    static extractKeyBundle(prefixedPubkey: Uint8Array): KeyBundle;
    static prefixedPubkey(keyBundle: KeyBundle): Uint8Array;
    static domainSeparatedHash(base: Uint8Array, domain: string): Uint8Array;
    static domainSeparatedHash(base: Sha256Hash, domain: string): Uint8Array;
    static slhDsaRequiredForTx(): boolean;
    static verifyPQ(prefixedPubkey: Uint8Array, sigBytes: Uint8Array, baseSighash: Sha256Hash): boolean;
    static verifyPQ(prefixedPubkey: Uint8Array, sigBytes: Uint8Array, baseSighash: Sha256Hash, requireSlhDsa: boolean): boolean;
    private static doVerifyPQ;
    static verifyProposerSignature(keyBundle: KeyBundle, sigBundle: SignatureBundle, signingHash: Uint8Array): boolean;
    static verifyProposerSignature(keyBundle: KeyBundle, sigBundle: SignatureBundle, signingHash: Uint8Array, requireSlhDsa: boolean): boolean;
}
//# sourceMappingURL=PQScriptUtils.d.ts.map