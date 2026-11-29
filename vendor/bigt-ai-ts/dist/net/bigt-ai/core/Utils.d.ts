import { BaseEncoding } from "../utils/BaseEncoding";
import { Sha256Hash } from "./Sha256Hash";
export declare function bufferToHex(buffer: Uint8Array): string;
export declare function hexToBuffer(hex: string): Uint8Array;
export declare function concatBuffers(buffer1: Uint8Array, buffer2: Uint8Array): Uint8Array;
export declare function reverseArray(arr: Uint8Array): Uint8Array;
export declare function allocBuffer(size: number): Uint8Array;
export declare function readUInt32LE(buffer: Uint8Array, offset: number): number;
export declare function readBigUInt64LE(buffer: Uint8Array, offset: number): bigint;
export declare function equals(a: Uint8Array, b: Uint8Array): boolean;
export declare function copy(source: Uint8Array, dest: Uint8Array, destStart?: number, srcStart?: number, srcEnd?: number): void;
export declare function readUInt8(arr: Uint8Array, offset: number): number;
export declare function readUInt16LE(arr: Uint8Array, offset: number): number;
export declare function readInt32BE(arr: Uint8Array, offset: number): number;
export declare function writeUInt32LE(arr: Uint8Array, value: number, offset: number): void;
export declare function writeUInt32BE(arr: Uint8Array, value: number, offset: number): void;
export declare function writeUInt16LE(arr: Uint8Array, value: number, offset: number): void;
export declare function writeBigUInt64LE(arr: Uint8Array, value: bigint, offset: number): void;
export declare class Utils {
    static readonly HEX: BaseEncoding;
    static base58ToBytes(base58String: string): Uint8Array;
    static bytesToBase58(bytes: Uint8Array): string;
    static toHexString(bytes: Uint8Array): string;
    static reverseBytes(bytes: Uint8Array): Uint8Array;
    static doubleDigest(buffer: Uint8Array): Uint8Array;
    static arraysEqual(a: Uint8Array, b: Uint8Array): boolean;
    static uint32ToByteStreamLE(value: number, stream: any): void;
    static int64ToByteStreamLE(value: bigint, stream: any): void;
    static readUint32(buffer: Uint8Array, offset: number): number;
    static readInt64(buffer: Uint8Array, offset: number): bigint;
    static reverseDwordBytes(bytes: Uint8Array, length: number): Uint8Array;
    static dateTimeFormat(date: number | Date): string;
    static maxOfMostFreq(...args: number[]): number;
    static decodeCompactBits(compact: number): bigint;
    static encodeCompactBits(value: bigint): number;
    /**
     * Calculates RIPEMD160(SHA256(input)). This is used in Address calculations.
     * @param {Uint8Array} input - The input data to hash
     * @returns {Uint8Array} - 20-byte RIPEMD160 hash of SHA256(input)
     */
    static sha256hash160(input: Uint8Array): Uint8Array;
    /**
     * Converts a BigInteger to a byte array that matches Java's BigInteger.toByteArray() method.
  
     * @param b The BigInteger to convert
     * @returns A byte array representing the BigInteger in two's-complement form
     */
    static bigIntToBytes(value: bigint): Uint8Array;
    static addAll(buffer1: Uint8Array, buffer2: Uint8Array): Uint8Array;
    static calculateMerkleRoot(hashes: Sha256Hash[]): Sha256Hash;
    static copyOf(original: Uint8Array, newLength: number): Uint8Array;
}
//# sourceMappingURL=Utils.d.ts.map