/**
 * Serializes and de-serializes a wallet to a byte array containing the legacy
 * protocol-buffer format (see `wallet.proto` in the Java blockchain codebase).
 *
 * This is the TypeScript port of the (removed) Java
 * `net.bigt-ai.wallet.WalletProtobufSerializer`, used to import old-format
 * `.wallet` files. Protocol buffers are a data interchange format developed by
 * Google with an efficient binary representation; conceptually they represent
 * data using (tag, length, value) tuples.
 *
 * The wallet message layout mirrors the removed `wallet.proto`:
 * <pre>
 * message Wallet {
 *   required string network_identifier = 1;
 *   optional bytes last_seen_block_hash = 2;
 *   repeated Key key = 3;
 *   optional EncryptionType encryption_type = 5;
 *   optional ScryptParameters encryption_parameters = 6;
 *   optional int32 version = 7;
 *   ...
 * }
 * </pre>
 */
import { Wallet } from "./Wallet";
import { KeyChainFactory } from "./KeyChainFactory";
import { NetworkParameters } from "../params/NetworkParameters";
import { Wallet as ProtoWallet } from "./Protos";
export declare class WalletProtobufSerializer {
    /**
     * Current version used for serializing wallets. A version higher than this
     * is considered to come from the future.
     */
    static readonly CURRENT_WALLET_VERSION = 1;
    /** 1 MB */
    private static readonly WALLET_SIZE_LIMIT;
    private keyChainFactory;
    constructor(keyChainFactory?: KeyChainFactory);
    setKeyChainFactory(keyChainFactory: KeyChainFactory): void;
    /**
     * Formats the given wallet (keys) as a byte array in protocol buffer format.
     */
    writeWallet(wallet: Wallet): Uint8Array;
    /**
     * Converts the given wallet to the object representation of the protocol
     * buffers.
     */
    walletToProto(wallet: Wallet): ProtoWallet;
    /**
     * Loads wallet data from the given protocol-buffer byte array.
     *
     * @throws UnreadableWalletException on corrupt data, an unknown network
     *         identifier, a future wallet version, or missing key data.
     */
    readWallet(input: Uint8Array): Wallet;
    /**
     * Loads wallet data from the given protocol buffer into a new Wallet.
     */
    readWalletFromProto(params: NetworkParameters, walletProto: ProtoWallet): Wallet;
    /**
     * Returns the loaded protocol buffer from the given byte array.
     */
    static parseToProto(input: Uint8Array): ProtoWallet;
    /**
     * Cheap test to see if the byte array is a wallet. This checks for the
     * network_identifier (field 1) at the start of the stream.
     */
    static isWallet(input: Uint8Array): boolean;
    private static networkFromID;
    private static parseWallet;
    private static parseKey;
    private static parseEncryptedData;
    private static parseScryptParameters;
    private static parseDeterministicKey;
    private static encodeWallet;
    private static encodeKey;
    private static encodeEncryptedData;
    private static encodeScryptParameters;
    private static encodeDeterministicKey;
}
//# sourceMappingURL=WalletProtobufSerializer.d.ts.map