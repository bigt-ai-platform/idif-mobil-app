/**
 * Minimal Protocol Buffers (proto2) wire-format codec.
 *
 * This is a small, dependency-free implementation of the protobuf wire format
 * used to read and write the legacy `.wallet` file format (see `wallet.proto`
 * in the Java blockchain codebase, `WalletProtobufSerializer.java`).
 *
 * Only the wire types used by the wallet schema are supported: varint (0),
 * fixed64 (1), length-delimited (2) and fixed32 (5).
 */
/** Protobuf wire types. */
export declare enum WireType {
    VARINT = 0,
    FIXED64 = 1,
    LENGTH_DELIMITED = 2,
    START_GROUP = 3,
    END_GROUP = 4,
    FIXED32 = 5
}
/**
 * A single decoded field. Exactly one of `varint`, `bytes`, `fixed32` or
 * `fixed64` is populated, depending on the wire type.
 */
export interface ProtoField {
    field: number;
    wireType: WireType;
    varint?: bigint;
    bytes?: Uint8Array;
    fixed32?: number;
    fixed64?: bigint;
}
/**
 * Decodes a protobuf message into a list of (field, wire type, value) tuples.
 * Unknown fields are retained but ignored by the typed accessors below.
 */
export declare function decodeProto(bytes: Uint8Array): ProtoField[];
export declare function firstVarint(fields: ProtoField[], field: number): bigint | undefined;
export declare function allVarints(fields: ProtoField[], field: number): bigint[];
export declare function firstBytes(fields: ProtoField[], field: number): Uint8Array | undefined;
export declare function firstString(fields: ProtoField[], field: number): string | undefined;
export declare function firstMessage(fields: ProtoField[], field: number): ProtoField[] | undefined;
export declare function repeatedBytes(fields: ProtoField[], field: number): Uint8Array[];
export declare function repeatedMessages(fields: ProtoField[], field: number): ProtoField[][];
export declare function encodeVarintField(field: number, value: bigint | number): Uint8Array;
export declare function encodeLengthDelimitedField(field: number, data: Uint8Array): Uint8Array;
export declare function encodeStringField(field: number, value: string): Uint8Array;
export declare function encodeMessageField(field: number, message: Uint8Array): Uint8Array;
export declare function concat(...parts: Uint8Array[]): Uint8Array;
//# sourceMappingURL=Protobuf.d.ts.map