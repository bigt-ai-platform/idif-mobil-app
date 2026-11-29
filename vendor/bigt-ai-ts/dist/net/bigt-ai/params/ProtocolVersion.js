// Enum for protocol versions, adapted from Java
// net.bigt-ai.params.ProtocolVersion
export var ProtocolVersion;
(function (ProtocolVersion) {
    ProtocolVersion[ProtocolVersion["MINIMUM"] = 70000] = "MINIMUM";
    ProtocolVersion[ProtocolVersion["PONG"] = 60001] = "PONG";
    ProtocolVersion[ProtocolVersion["CURRENT"] = 70001] = "CURRENT";
})(ProtocolVersion || (ProtocolVersion = {}));
// Alias for compatibility with Java code
export const BLOOM_FILTER = ProtocolVersion.MINIMUM;
