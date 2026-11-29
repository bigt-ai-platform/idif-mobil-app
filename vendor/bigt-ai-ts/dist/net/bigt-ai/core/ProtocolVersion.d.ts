export declare enum ProtocolVersion {
    MINIMUM = 70000,
    PONG = 60001,
    CURRENT = 70001
}
export declare const BLOOM_FILTER = ProtocolVersion.MINIMUM;
export declare function getBitcoinProtocolVersion(version: ProtocolVersion): number;
//# sourceMappingURL=ProtocolVersion.d.ts.map