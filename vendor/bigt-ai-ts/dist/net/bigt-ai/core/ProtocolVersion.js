export var ProtocolVersion;
(function (ProtocolVersion) {
    ProtocolVersion[ProtocolVersion["MINIMUM"] = 70000] = "MINIMUM";
    ProtocolVersion[ProtocolVersion["PONG"] = 60001] = "PONG";
    ProtocolVersion[ProtocolVersion["CURRENT"] = 70001] = "CURRENT";
})(ProtocolVersion || (ProtocolVersion = {}));
export const BLOOM_FILTER = ProtocolVersion.MINIMUM;
export function getBitcoinProtocolVersion(version) {
    return version;
}
