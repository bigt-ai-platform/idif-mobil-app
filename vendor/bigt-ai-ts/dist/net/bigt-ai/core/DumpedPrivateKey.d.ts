import { NetworkParameters } from '../params/NetworkParameters';
import { VersionedChecksummedBytes } from './VersionedChecksummedBytes';
import { ECKey } from './ECKey';
import { PQKey } from '../crypto/pq/PQKey';
/**
 * Parses and generates private keys in the form used by the Bitcoin "dumpprivkey" command (WIF). This is the private key
 * bytes with a header byte and 4 checksum bytes at the end. If there are 33 private key bytes instead of 32, then
 * the last byte is a discriminator value for the compressed pubkey.
 *
 * <p>Re-introduced so legacy EC private keys can be imported/exported in the
 * standard WIF form alongside the new {@code PQKey} type.</p>
 */
export declare class DumpedPrivateKey extends VersionedChecksummedBytes {
    private compressed;
    private params;
    /**
     * Construct a private key from its Base58 representation.
     */
    static fromBase58(base58: string): DumpedPrivateKey;
    static fromBase58(params: NetworkParameters | null, base58: string): DumpedPrivateKey;
    /** Legacy alias for {@link #fromBase58(NetworkParameters, String)}. */
    static fromBase58WithParams(base58: string, params: NetworkParameters): DumpedPrivateKey;
    static parseBase58(params: NetworkParameters, base58: string): DumpedPrivateKey;
    constructor(params: NetworkParameters, keyBytes: Uint8Array, compressed: boolean);
    private static encode;
    static encodePrivateKey(params: NetworkParameters, privKeyBytes: Uint8Array, compressed: boolean): DumpedPrivateKey;
    isCompressed(): boolean;
    /** Returns an ECKey created from this encoded private key. */
    getKey(): ECKey;
    /** Returns a PQKey created from this private key. */
    toPQKey(): PQKey;
    toString(): string;
    clone(): DumpedPrivateKey;
}
//# sourceMappingURL=DumpedPrivateKey.d.ts.map