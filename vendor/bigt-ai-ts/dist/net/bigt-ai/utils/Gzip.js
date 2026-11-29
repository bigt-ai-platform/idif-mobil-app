import * as zlib from 'zlib';
import { promisify } from 'util';
const gunzip = promisify(zlib.gunzip);
const gzip = promisify(zlib.gzip);
export class Gzip {
    static async decompressOut(contentBytes) {
        if (contentBytes.length === 0) {
            return this.EMPTY_BYTE_ARRAY;
        }
        return gunzip(contentBytes);
    }
    static async compress(data) {
        return gzip(data);
    }
    static async decompress(data) {
        return gunzip(data);
    }
}
Gzip.EMPTY_BYTE_ARRAY = new Uint8Array(0);
Gzip.BUFFER_SIZE = 8192;
