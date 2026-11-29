export declare class PQKeyDerivation {
    static hkdfExtract(salt: Uint8Array, ikm: Uint8Array): Uint8Array;
    static hkdfExpand(prk: Uint8Array, info: Uint8Array, length: number): Uint8Array;
    static deriveRootKeyMaterial(seed: Uint8Array): Uint8Array;
    static deriveChildKey(prk: Uint8Array, index: number, suite: number): Uint8Array;
    static getMLDSASeed(keyMaterial: Uint8Array): Uint8Array;
    static getSLHDSASeed(keyMaterial: Uint8Array): Uint8Array;
}
//# sourceMappingURL=PQKeyDerivation.d.ts.map