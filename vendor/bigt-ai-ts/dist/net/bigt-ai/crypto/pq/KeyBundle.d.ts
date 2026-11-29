export declare class KeyBundle {
    readonly version: number;
    readonly entries: KeyBundleEntry[];
    constructor(entries: KeyBundleEntry[], version?: number);
    getEntry(algorithm: number): KeyBundleEntry | undefined;
    serialize(): Uint8Array;
    static deserialize(bytes: Uint8Array): KeyBundle;
}
export declare class KeyBundleEntry {
    readonly algorithm: number;
    readonly publicKey: Uint8Array;
    constructor(algorithm: number, publicKey: Uint8Array);
}
//# sourceMappingURL=KeyBundle.d.ts.map