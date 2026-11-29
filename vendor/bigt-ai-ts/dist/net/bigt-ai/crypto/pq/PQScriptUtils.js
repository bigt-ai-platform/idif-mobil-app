import { PQConstants } from './PQConstants.js';
import { KeyBundle } from './KeyBundle.js';
import { SignatureBundle } from './SignatureBundle.js';
import { Sha256Hash } from '../../core/Sha256Hash.js';
import { BcPQSignatureProvider } from './PQSignatureProvider.js';
export class PQScriptUtils {
    static setProvider(p) {
        PQScriptUtils.provider = p;
    }
    static getProvider() {
        if (PQScriptUtils.provider == null)
            PQScriptUtils.provider = new BcPQSignatureProvider();
        return PQScriptUtils.provider;
    }
    static isPQPubkey(pubkey) {
        return (pubkey != null &&
            pubkey.length > 1 &&
            pubkey[0] === PQScriptUtils.PQ_PUBKEY_PREFIX);
    }
    static extractKeyBundle(prefixedPubkey) {
        return KeyBundle.deserialize(prefixedPubkey.slice(1));
    }
    static prefixedPubkey(keyBundle) {
        const bundleBytes = keyBundle.serialize();
        const result = new Uint8Array(1 + bundleBytes.length);
        result[0] = PQScriptUtils.PQ_PUBKEY_PREFIX;
        result.set(bundleBytes, 1);
        return result;
    }
    static domainSeparatedHash(base, domain) {
        const baseBytes = base instanceof Sha256Hash ? base.getBytes() : base;
        const domainBytes = new TextEncoder().encode(domain);
        const combined = new Uint8Array(domainBytes.length + baseBytes.length);
        combined.set(domainBytes, 0);
        combined.set(baseBytes, domainBytes.length);
        return Sha256Hash.hash(combined);
    }
    static slhDsaRequiredForTx() {
        return PQConstants.dualActivationHeightFromProperty() >= 0;
    }
    static verifyPQ(prefixedPubkey, sigBytes, baseSighash, requireSlhDsa) {
        const require = requireSlhDsa === undefined ? PQScriptUtils.slhDsaRequiredForTx() : requireSlhDsa;
        const keyMaterial = new Uint8Array(1 + prefixedPubkey.length + sigBytes.length + baseSighash.getBytes().length);
        keyMaterial[0] = require ? 1 : 0;
        let off = 1;
        keyMaterial.set(prefixedPubkey, off);
        off += prefixedPubkey.length;
        keyMaterial.set(sigBytes, off);
        off += sigBytes.length;
        keyMaterial.set(baseSighash.getBytes(), off);
        const digestKey = Sha256Hash.of(keyMaterial).toString();
        const cached = PQScriptUtils.verifyCache.get(digestKey);
        if (cached !== undefined)
            return cached;
        const ok = PQScriptUtils.doVerifyPQ(prefixedPubkey, sigBytes, baseSighash, require);
        if (ok) {
            if (PQScriptUtils.verifyCache.size >= PQScriptUtils.VERIFY_CACHE_MAX)
                PQScriptUtils.verifyCache.delete(PQScriptUtils.verifyCache.keys().next().value);
            PQScriptUtils.verifyCache.set(digestKey, true);
        }
        return ok;
    }
    static doVerifyPQ(prefixedPubkey, sigBytes, baseSighash, requireSlhDsa) {
        try {
            const keyBundle = PQScriptUtils.extractKeyBundle(prefixedPubkey);
            const sigBundle = SignatureBundle.deserialize(sigBytes);
            const p = PQScriptUtils.getProvider();
            const txHash = PQScriptUtils.domainSeparatedHash(baseSighash.getBytes(), PQConstants.TX_DOMAIN);
            const mlMsg = PQScriptUtils.domainSeparatedHash(txHash, PQConstants.MLDSA_SIG_DOMAIN);
            const mlKey = keyBundle.getEntry(PQConstants.ALG_ML_DSA_87);
            const mlSig = sigBundle.getEntry(PQConstants.ALG_ML_DSA_87);
            if (mlKey == null || mlSig == null)
                return false;
            if (!p.verify(PQConstants.ALG_ML_DSA_87, mlKey.publicKey, mlMsg, mlSig.signature))
                return false;
            const slhKey = keyBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
            if (slhKey != null) {
                const slhSig = sigBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
                if (slhSig == null) {
                    if (requireSlhDsa)
                        return false;
                }
                else {
                    const slhMsg = PQScriptUtils.domainSeparatedHash(txHash, PQConstants.SLHDSA_SIG_DOMAIN);
                    if (!p.verify(PQConstants.ALG_SLH_DSA_SHA2_256S, slhKey.publicKey, slhMsg, slhSig.signature))
                        return false;
                }
            }
            return true;
        }
        catch (e) {
            return false;
        }
    }
    static verifyProposerSignature(keyBundle, sigBundle, signingHash, requireSlhDsa) {
        const require = requireSlhDsa === undefined ? true : requireSlhDsa;
        try {
            const p = PQScriptUtils.getProvider();
            const mlMsg = PQScriptUtils.domainSeparatedHash(signingHash, PQConstants.MLDSA_SIG_DOMAIN);
            const mlKey = keyBundle.getEntry(PQConstants.ALG_ML_DSA_87);
            const mlSig = sigBundle.getEntry(PQConstants.ALG_ML_DSA_87);
            if (mlKey == null || mlSig == null)
                return false;
            if (!p.verify(PQConstants.ALG_ML_DSA_87, mlKey.publicKey, mlMsg, mlSig.signature))
                return false;
            const slhMsg = PQScriptUtils.domainSeparatedHash(signingHash, PQConstants.SLHDSA_SIG_DOMAIN);
            const slhKey = keyBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
            const slhSig = sigBundle.getEntry(PQConstants.ALG_SLH_DSA_SHA2_256S);
            if (require) {
                if (slhKey == null || slhSig == null)
                    return false;
                if (!p.verify(PQConstants.ALG_SLH_DSA_SHA2_256S, slhKey.publicKey, slhMsg, slhSig.signature))
                    return false;
            }
            else {
                if (slhKey != null && slhSig != null) {
                    if (!p.verify(PQConstants.ALG_SLH_DSA_SHA2_256S, slhKey.publicKey, slhMsg, slhSig.signature))
                        return false;
                }
            }
            return true;
        }
        catch (e) {
            return false;
        }
    }
}
PQScriptUtils.PQ_PUBKEY_PREFIX = 0x05;
PQScriptUtils.provider = null;
PQScriptUtils.verifyCache = new Map();
PQScriptUtils.VERIFY_CACHE_MAX = 100000;
