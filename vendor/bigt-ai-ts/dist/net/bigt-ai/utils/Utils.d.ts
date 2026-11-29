import { ContractEventInfo } from "../core/ContractEventInfo";
import { Token } from "../core/Token";
import { TokenKeyValues } from "../core/TokenKeyValues";
import { BaseEncoding } from "./BaseEncoding";
import { UnsafeByteArrayOutputStream } from "../core/UnsafeByteArrayOutputStream";
import { DataInputStream } from "../utils/DataInputStream";
/**
 * A collection of various utility methods that are helpful for working with the
 * Bitcoin protocol.
 */
export declare class Utils {
    static readonly BITCOIN_SIGNED_MESSAGE_HEADER = "Bitcoin Signed Message:\n";
    static readonly BITCOIN_SIGNED_MESSAGE_HEADER_BYTES: Uint8Array<ArrayBuffer>;
    static readonly HEX: BaseEncoding;
    /**
     * Converts a BigInt to a byte array that matches Java's BigInteger.toByteArray() method.
     * This method returns a byte array containing the two's-complement representation of this BigInt.
     * The byte array will be in big-endian byte-order: the most significant byte is in the zeroth element.
     * The array will contain the minimum number of bytes required to represent this BigInt,
     * including at least one sign bit, which is (ceil((this.bitLength() + 1)/8)).
     *
     * @param b The BigInt to convert
     * @returns A byte array representing the BigInt in two's-complement form
     */
    static bigIntToBytes(b: bigint | number): Uint8Array;
    /**
     * Converts a BigInt to a fixed-size byte array.
     *
     * @param value The BigInt to convert
     * @param length The fixed length of the output array
     * @returns A byte array of the specified length representing the BigInt
     */
    static bigIntToBytesFixed(value: bigint | number, length: number): Uint8Array;
    /**
     * Converts a byte array to a BigInt, matching Java's BigInteger(byte[]) constructor.
     * This method interprets the byte array as a two's-complement representation of a BigInt.
     * The first byte's most significant bit indicates the sign (1 for negative, 0 for positive).
     *
     * @param bytes The byte array to convert
     * @returns A BigInt representing the value in the byte array
     */
    static bytesToBigInt(bytes: Uint8Array): bigint;
    static uint32ToByteArrayBE(val: number, out: Uint8Array, offset: number): void;
    static uint32ToByteArrayLE(val: number, out: Uint8Array, offset: number): void;
    static uint64ToByteArrayLE(val: bigint | number, out: Uint8Array, offset: number): void;
    static bytesToByteStream(b: Uint8Array, stream: any): void;
    static uint32ToByteStreamLE(val: number, stream: any): void;
    static writeVarIntLE(value: number, stream: any): void;
    static isLessThanUnsigned(n1: number, n2: number): boolean;
    static isLessThanOrEqualToUnsigned(n1: number, n2: number): boolean;
    static reverseBytes(bytes: Uint8Array): Uint8Array;
    static reverseDwordBytes(bytes: Uint8Array, trimLength: number): Uint8Array;
    static readUint32(bytes: Uint8Array, offset: number): number;
    static readInt64(bytes: Uint8Array, offset: number): bigint;
    static readUint64(bytes: Uint8Array, offset: number): bigint;
    static readUint32BE(bytes: Uint8Array, offset: number): number;
    static readNBytesString(dis: DataInputStream): string | null;
    static readNBytes(dis: DataInputStream): Uint8Array | null;
    static writeNBytesString(dos: UnsafeByteArrayOutputStream, message: string | null): void;
    static writeLong(dos: UnsafeByteArrayOutputStream, message: number | null): void;
    static readLong(dis: DataInputStream): number | null;
    static writeNBytes(dos: UnsafeByteArrayOutputStream, message: Uint8Array | null): void;
    static readUint16BE(bytes: Uint8Array, offset: number): number;
    static sha256hash160(input: Uint8Array): Uint8Array;
    static decodeMPI(mpi: Uint8Array, hasLength: boolean): bigint;
    static encodeMPI(value: bigint | number, includeLength: boolean): Uint8Array;
    static decodeCompactBits(compact: number): bigint;
    static encodeCompactBits(value: bigint | number): number;
    static mockTime: Date | null;
    static rollMockClock(seconds: number): Date;
    static rollMockClockMillis(millis: number): Date;
    static unsetMockClock(): void;
    static setMockClock(): void;
    static setMockClockWithSeconds(mockClockSeconds: number): void;
    static now(): Date;
    static currentTimeMillis(): number;
    static currentTimeSeconds(): number;
    static dateTimeFormat(dateTime: Date | number): string;
    static join(items: Iterable<any>): string;
    static copyOf(input: Uint8Array, length: number): Uint8Array;
    static appendByte(bytes: Uint8Array, b: number): Uint8Array;
    static toString(bytes: Uint8Array, charsetName: string): string;
    static isWindows(): boolean;
    static checkBitLE(data: Uint8Array, index: number): boolean;
    static setBitLE(data: Uint8Array, index: number): void;
    static isBlank(cs: string | null | undefined): boolean;
    static strLength(cs: string | null | undefined): number;
    static addAll(array1: Uint8Array, array2: Uint8Array): Uint8Array;
    static clone(array: Uint8Array | null): Uint8Array | null;
    checkContractBase(contractEventInfo: ContractEventInfo, contract: Token): void;
    findContractValue(t: TokenKeyValues | null, key: string): string | null;
    static arraysEqual(a: Uint8Array, b: Uint8Array): boolean;
    /**
     * Compares two Buffers for byte-wise equality.
     */
    static bytesEqual(a: Uint8Array, b: Uint8Array): boolean;
    static hashCode(data: Uint8Array): number;
}
//# sourceMappingURL=Utils.d.ts.map