/**
 * Abstract class representing network parameters for different blockchain networks.
 */
import { BitcoinSerializer } from "../core/BitcoinSerializer";
export declare abstract class NetworkParameters {
    static readonly HEADER_SIZE = 168;
    static readonly BLOCK_VERSION_GENESIS = 1;
    static readonly MAX_DEFAULT_BLOCK_SIZE = 1000000;
    static readonly MAX_REWARD_BLOCK_SIZE = 1000000;
    static readonly ALLOWED_TIME_DRIFT: number;
    static readonly MAX_BLOCK_SIGOPS = 20000;
    static readonly ORDER_TIMEOUT_MAX: number;
    static readonly BIGT_AI_TOKENID_STRING = "bc";
    static getBIGT_AI_TOKENID(): Uint8Array<ArrayBuffer>;
    static readonly BIGT_AI_TOKENNAME = "Bigt-Ai";
    static readonly BIGT_AI_DECIMAL = 6;
    static readonly ID_MAINNET = "main";
    static readonly ID_UNITTESTNET = "test";
    static readonly BigtAiCoinTotal: bigint;
    protected chainId: string;
    /** The chain id (e.g. "L0", "ordermatch"). Never null. */
    getChainId(): string;
    setChainId(chainId: string): void;
    /** Whether this chain's genesis block should mint the native BIG token. */
    genesisMintsBIG(): boolean;
    abstract getP2SHHeader(): number;
    abstract getAddressHeader(): number;
    abstract getAcceptableAddressCodes(): number[];
    abstract getId(): string;
    abstract getMaxTarget(): bigint;
    abstract getProtocolVersionNum(version: number): number;
    abstract getBip32HeaderPub(): number;
    abstract getBip32HeaderPriv(): number;
    abstract getDumpedPrivateKeyHeader(): number;
    abstract serverSeeds(): string[];
    abstract getDnsSeeds(): string[];
    abstract getGenesisPub(): string;
    abstract getPacketMagic(): number;
    protected readonly pqSuiteActivation: Map<number, number>;
    getPqSuites(): number[];
    addPqSuite(suiteId: number): void;
    removePqSuite(suiteId: number): void;
    getPqSuiteActivationHeight(suiteId: number): number;
    setPqSuiteActivationHeight(suiteId: number, height: number): void;
    isPqEnabled(): boolean;
    isPqSuiteActive(suiteId: number): boolean;
    isPqSuiteActive(suiteId: number, height: number): boolean;
    getSerializer(parseRetain: boolean): BitcoinSerializer;
    private defaultSerializer;
    /**
     * Return the default serializer for this network. This is a shared serializer.
     */
    getDefaultSerializer(): BitcoinSerializer;
}
//# sourceMappingURL=NetworkParameters.d.ts.map