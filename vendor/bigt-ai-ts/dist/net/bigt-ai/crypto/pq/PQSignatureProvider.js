import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_256s } from '@noble/post-quantum/slh-dsa.js';
import { PQConstants } from './PQConstants.js';
import { sha256Drbg, MLDSA_SEED_BYTES, SLHDSA_SEED_BYTES } from './sha256Drbg.js';
export class UnsupportedOperationException extends Error {
    constructor(message) {
        super(message);
        this.name = 'UnsupportedOperationException';
    }
}
export class BcPQSignatureProvider {
    supportedAlgorithms() {
        return [PQConstants.ALG_ML_DSA_87, PQConstants.ALG_SLH_DSA_SHA2_256S];
    }
    generateKeyPair(algorithm, seed) {
        switch (algorithm) {
            case PQConstants.ALG_ML_DSA_87:
                return this.generateMLDSA(seed);
            case PQConstants.ALG_SLH_DSA_SHA2_256S:
                return this.generateSLHDSA(seed);
            default:
                throw new UnsupportedOperationException("Unsupported algorithm: " + algorithm);
        }
    }
    sign(algorithm, privateKey, message) {
        switch (algorithm) {
            case PQConstants.ALG_ML_DSA_87:
                return ml_dsa87.sign(message, privateKey);
            case PQConstants.ALG_SLH_DSA_SHA2_256S:
                return slh_dsa_sha2_256s.sign(message, privateKey);
            default:
                throw new UnsupportedOperationException("Unsupported algorithm: " + algorithm);
        }
    }
    verify(algorithm, publicKey, message, signature) {
        switch (algorithm) {
            case PQConstants.ALG_ML_DSA_87:
                return ml_dsa87.verify(signature, message, publicKey);
            case PQConstants.ALG_SLH_DSA_SHA2_256S:
                return slh_dsa_sha2_256s.verify(signature, message, publicKey);
            default:
                throw new UnsupportedOperationException("Unsupported algorithm: " + algorithm);
        }
    }
    generateMLDSA(seed) {
        const xi = sha256Drbg(seed, MLDSA_SEED_BYTES);
        const kp = ml_dsa87.keygen(xi);
        return {
            algorithm: PQConstants.ALG_ML_DSA_87,
            publicKey: kp.publicKey,
            privateKey: kp.secretKey,
        };
    }
    generateSLHDSA(seed) {
        const expanded = sha256Drbg(seed, SLHDSA_SEED_BYTES);
        const kp = slh_dsa_sha2_256s.keygen(expanded);
        return {
            algorithm: PQConstants.ALG_SLH_DSA_SHA2_256S,
            publicKey: kp.publicKey,
            privateKey: kp.secretKey,
        };
    }
}
