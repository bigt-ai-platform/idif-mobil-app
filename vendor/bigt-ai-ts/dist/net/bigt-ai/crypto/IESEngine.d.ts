import { ECPoint } from '../core/ECPoint';
import { Digest } from './ConcatKDFBytesGenerator';
export interface BasicAgreement {
    init(privKey: CipherParameters): void;
    calculateAgreement(pubKey: CipherParameters): bigint;
    getFieldSize(): number;
}
export interface DerivationFunction {
    init(param: DerivationParameters): void;
    generateBytes(out: Uint8Array, outOff: number, len: number): number;
}
export interface Mac {
    init(key: CipherParameters): void;
    update(input: Uint8Array, inOff: number, len: number): void;
    doFinal(out: Uint8Array, outOff: number): number;
    getMacSize(): number;
    reset(): void;
}
export interface BufferedBlockCipher {
    init(forEncryption: boolean, params: CipherParameters): void;
    processBytes(input: Uint8Array, inOff: number, len: number, output: Uint8Array, outOff: number): number;
    doFinal(output: Uint8Array, outOff: number): number;
    getOutputSize(len: number): number;
    getUpdateOutputSize(len: number): number;
    reset(): void;
}
export interface CipherParameters {
}
export declare class KeyParameter implements CipherParameters {
    key: Uint8Array;
    constructor(key: Uint8Array);
}
export declare class ParametersWithIV implements CipherParameters {
    parameters: CipherParameters;
    iv: Uint8Array;
    constructor(parameters: CipherParameters, iv: Uint8Array);
}
export interface DerivationParameters {
}
export declare class IESParameters implements DerivationParameters {
    derivationV: Uint8Array | null;
    encodingV: Uint8Array | null;
    macKeySize: number;
    cipherKeySize?: number;
    constructor(derivationV: Uint8Array | null, encodingV: Uint8Array | null, macKeySize: number, cipherKeySize?: number);
}
export declare class IESWithCipherParameters extends IESParameters {
}
export interface KeyParser {
    readKey(input: Uint8Array): CipherParameters;
}
export interface EphemeralKeyPair {
    getKeyPair(): {
        getPrivate(): CipherParameters;
        getPublic(): CipherParameters;
    };
    getEncodedPublicKey(): Uint8Array;
}
export interface EphemeralKeyPairGenerator {
    generate(): EphemeralKeyPair;
}
export declare class ECDHBasicAgreement implements BasicAgreement {
    private readonly curve;
    private privateKey;
    init(privKey: CipherParameters): void;
    calculateAgreement(pubKey: CipherParameters): bigint;
    getFieldSize(): number;
}
export declare class HMacSHA256 implements Mac {
    private key;
    private readonly _macSize;
    init(key: CipherParameters): void;
    update(input: Uint8Array, inOff: number, len: number): void;
    doFinal(out: Uint8Array, outOff: number): number;
    getMacSize(): number;
    reset(): void;
}
export declare class AESEngine implements BufferedBlockCipher {
    private _forEncryption;
    private _key;
    private _iv;
    init(forEncryption: boolean, params: CipherParameters): void;
    processBytes(input: Uint8Array, inOff: number, len: number, output: Uint8Array, outOff: number): number;
    doFinal(output: Uint8Array, outOff: number): number;
    getOutputSize(len: number): number;
    getUpdateOutputSize(len: number): number;
    reset(): void;
}
export declare class ECPrivateKeyParameters implements CipherParameters {
    d: bigint;
    curve: any;
    constructor(d: bigint, curve: any);
}
export declare class ECPublicKeyParameters implements CipherParameters {
    q: ECPoint;
    curve: any;
    constructor(q: ECPoint, curve: any);
}
export declare class IESEngine {
    private readonly hash;
    private readonly agree;
    private readonly kdf;
    private readonly mac;
    private readonly cipher;
    private readonly macBuf;
    private forEncryption;
    private privParam;
    private pubParam;
    private param;
    private V;
    private keyPairGenerator;
    private keyParser;
    private IV;
    private hashK2;
    constructor(agree: BasicAgreement, kdf: DerivationFunction, mac: Mac, hash: Digest, cipher: BufferedBlockCipher | null);
    setHashMacKey(hashK2: boolean): void;
    init(forEncryption: boolean, privParam: CipherParameters, pubParam: CipherParameters, params: CipherParameters): void;
    init(publicKey: CipherParameters, params: CipherParameters, ephemeralKeyPairGenerator: EphemeralKeyPairGenerator): void;
    init(privateKey: CipherParameters, params: CipherParameters, publicKeyParser: KeyParser): void;
    private extractParams;
    getCipher(): BufferedBlockCipher | null;
    getMac(): Mac;
    private static bigIntegerToBytes;
    private static bytesEqual;
}
//# sourceMappingURL=IESEngine.d.ts.map