import { VersionedChecksummedBytes } from './VersionedChecksummedBytes.js';
import { ECKey } from './ECKey.js';
import { AddressFormatException } from '../exception/AddressFormatException.js';
import { WrongNetworkException } from '../exception/WrongNetworkException.js';
/**
 * Parses and generates private keys in the form used by the Bitcoin "dumpprivkey" command (WIF). This is the private key
 * bytes with a header byte and 4 checksum bytes at the end. If there are 33 private key bytes instead of 32, then
 * the last byte is a discriminator value for the compressed pubkey.
 *
 * <p>Re-introduced so legacy EC private keys can be imported/exported in the
 * standard WIF form alongside the new {@code PQKey} type.</p>
 */
export class DumpedPrivateKey extends VersionedChecksummedBytes {
    static fromBase58(...args) {
        let params = null;
        let base58;
        if (args.length === 2) {
            params = args[0];
            base58 = args[1];
        }
        else {
            base58 = args[0];
        }
        const vcb = VersionedChecksummedBytes.fromBase58(base58);
        if (params !== null && vcb.getVersion() !== params.getDumpedPrivateKeyHeader()) {
            throw new WrongNetworkException(vcb.getVersion(), [params.getDumpedPrivateKeyHeader()]);
        }
        const bytes = vcb.getBytes();
        let compressed;
        let privBytes;
        if (bytes.length === 33 && bytes[32] === 1) {
            compressed = true;
            privBytes = bytes.slice(0, 32);
        }
        else if (bytes.length === 32) {
            compressed = false;
            privBytes = bytes;
        }
        else {
            throw new AddressFormatException('Wrong number of bytes for a private key, not 32 or 33');
        }
        return new DumpedPrivateKey(params, privBytes, compressed);
    }
    /** Legacy alias for {@link #fromBase58(NetworkParameters, String)}. */
    static fromBase58WithParams(base58, params) {
        return DumpedPrivateKey.fromBase58(params, base58);
    }
    static parseBase58(params, base58) {
        return DumpedPrivateKey.fromBase58(params, base58);
    }
    // Used by ECKey.getPrivateKeyAsWiF()
    constructor(params, keyBytes, compressed) {
        super(params.getDumpedPrivateKeyHeader(), DumpedPrivateKey.encode(keyBytes, compressed));
        this.params = params;
        this.compressed = compressed;
    }
    static encode(keyBytes, compressed) {
        if (keyBytes.length !== 32) {
            throw new Error('Private keys must be 32 bytes');
        }
        if (!compressed) {
            return keyBytes;
        }
        // Keys that have compressed public components have an extra 1 byte on the end in dumped form.
        const bytes = new Uint8Array(33);
        bytes.set(keyBytes, 0);
        bytes[32] = 1;
        return bytes;
    }
    static encodePrivateKey(params, privKeyBytes, compressed) {
        if (privKeyBytes.length !== 32) {
            throw new Error('Private key must be 32 bytes');
        }
        return new DumpedPrivateKey(params, privKeyBytes, compressed);
    }
    isCompressed() {
        return this.compressed;
    }
    /** Returns an ECKey created from this encoded private key. */
    getKey() {
        const bytes = this.getBytes();
        const compressed = bytes.length === 33 && bytes[32] === 1;
        const privBytes = compressed ? bytes.slice(0, 32) : bytes;
        const key = ECKey.fromPrivate(privBytes, true);
        return compressed ? key : key.decompress();
    }
    /** Returns a PQKey created from this private key. */
    toPQKey() {
        throw new Error("EC dumped private key cannot be converted to PQ key; use PQKey.createNew()");
    }
    toString() {
        return super.toString();
    }
    clone() {
        return new DumpedPrivateKey(this.params, this.compressed ? this.getBytes().slice(0, 32) : this.getBytes(), this.compressed);
    }
}
