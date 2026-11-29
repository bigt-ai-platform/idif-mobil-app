/**
 * Abstract class representing network parameters for different blockchain networks.
 */
import { BitcoinSerializer } from "../core/BitcoinSerializer.js";
export class NetworkParameters {
    constructor() {
        this.chainId = "L0";
        this.pqSuiteActivation = new Map();
        this.defaultSerializer = null;
    }
    static getBIGT_AI_TOKENID() {
        // Simple hex decoder to avoid circular dependencies
        const tokenString = this.BIGT_AI_TOKENID_STRING;
        const bytes = [];
        for (let i = 0; i < tokenString.length; i += 2) {
            bytes.push(parseInt(tokenString.substr(i, 2), 16));
        }
        return new Uint8Array(bytes);
    }
    /** The chain id (e.g. "L0", "ordermatch"). Never null. */
    getChainId() {
        return this.chainId;
    }
    setChainId(chainId) {
        this.chainId = chainId;
    }
    /** Whether this chain's genesis block should mint the native BIG token. */
    genesisMintsBIG() {
        return true;
    }
    getPqSuites() {
        return Array.from(this.pqSuiteActivation.keys());
    }
    addPqSuite(suiteId) {
        this.pqSuiteActivation.set(suiteId, 0);
    }
    removePqSuite(suiteId) {
        this.pqSuiteActivation.delete(suiteId);
    }
    getPqSuiteActivationHeight(suiteId) {
        const h = this.pqSuiteActivation.get(suiteId);
        return h === undefined ? -1 : h;
    }
    setPqSuiteActivationHeight(suiteId, height) {
        this.pqSuiteActivation.set(suiteId, height);
    }
    isPqEnabled() {
        return this.pqSuiteActivation.size > 0;
    }
    isPqSuiteActive(suiteId, height) {
        if (height === undefined)
            return this.pqSuiteActivation.has(suiteId);
        const h = this.pqSuiteActivation.get(suiteId);
        return h !== undefined && height >= h;
    }
    getSerializer(parseRetain) {
        return new BitcoinSerializer(this, parseRetain);
    }
    /**
     * Return the default serializer for this network. This is a shared serializer.
     */
    getDefaultSerializer() {
        // Construct a default serializer if we don't have one
        if (this.defaultSerializer === null) {
            // Don't grab a lock unless we absolutely need it
            // In TypeScript/JavaScript we don't need synchronization as it's single-threaded
            // Now we have a lock, double check there's still no serializer
            // and create one if so.
            if (this.defaultSerializer === null) {
                // As the serializers are intended to be immutable, creating
                // two due to a race condition should not be a problem,
                // however to be safe we ensure only one exists for each network.
                this.defaultSerializer = this.getSerializer(false);
            }
        }
        return this.defaultSerializer;
    }
}
// Static constants
NetworkParameters.HEADER_SIZE = 168;
/*
  80 + // Standard Bitcoin block header size
  32 + // additional branch prev block
  2 * 4 + // time and difftarget from int to long (8 bytes each instead of 4)
  8 + // sequence (lastMiningReward) long
  20 + // miner address
  4 + // blockType
  8; // height
  */
NetworkParameters.BLOCK_VERSION_GENESIS = 1;
NetworkParameters.MAX_DEFAULT_BLOCK_SIZE = 1000000;
NetworkParameters.MAX_REWARD_BLOCK_SIZE = 1000000;
NetworkParameters.ALLOWED_TIME_DRIFT = 2 * 60 * 60; // 2 hours
NetworkParameters.MAX_BLOCK_SIGOPS = 20000;
NetworkParameters.ORDER_TIMEOUT_MAX = 8 * 60 * 60; // 8 hours in seconds (matches Java)
NetworkParameters.BIGT_AI_TOKENID_STRING = "bc";
NetworkParameters.BIGT_AI_TOKENNAME = "Bigt-Ai";
NetworkParameters.BIGT_AI_DECIMAL = 6;
NetworkParameters.ID_MAINNET = "main";
NetworkParameters.ID_UNITTESTNET = "test";
NetworkParameters.BigtAiCoinTotal = BigInt(10) ** BigInt(11 + NetworkParameters.BIGT_AI_DECIMAL);
