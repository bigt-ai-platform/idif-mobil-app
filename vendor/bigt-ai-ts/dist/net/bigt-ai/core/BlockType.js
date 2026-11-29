import { NetworkParameters } from '../params/NetworkParameters.js';
export var BlockType;
(function (BlockType) {
    BlockType[BlockType["BLOCKTYPE_INITIAL"] = 0] = "BLOCKTYPE_INITIAL";
    BlockType[BlockType["BLOCKTYPE_TRANSFER"] = 1] = "BLOCKTYPE_TRANSFER";
    BlockType[BlockType["BLOCKTYPE_REWARD"] = 2] = "BLOCKTYPE_REWARD";
    BlockType[BlockType["BLOCKTYPE_TOKEN_CREATION"] = 3] = "BLOCKTYPE_TOKEN_CREATION";
    BlockType[BlockType["BLOCKTYPE_USERDATA"] = 4] = "BLOCKTYPE_USERDATA";
    BlockType[BlockType["BLOCKTYPE_CONTRACT_EVENT"] = 5] = "BLOCKTYPE_CONTRACT_EVENT";
    BlockType[BlockType["BLOCKTYPE_GOVERNANCE"] = 6] = "BLOCKTYPE_GOVERNANCE";
    BlockType[BlockType["BLOCKTYPE_FILE"] = 7] = "BLOCKTYPE_FILE";
    BlockType[BlockType["BLOCKTYPE_CONTRACT_EXECUTE"] = 8] = "BLOCKTYPE_CONTRACT_EXECUTE";
    BlockType[BlockType["BLOCKTYPE_CROSSTANGLE"] = 9] = "BLOCKTYPE_CROSSTANGLE";
    BlockType[BlockType["BLOCKTYPE_ORDER_OPEN"] = 10] = "BLOCKTYPE_ORDER_OPEN";
    BlockType[BlockType["BLOCKTYPE_ORDER_CANCEL"] = 11] = "BLOCKTYPE_ORDER_CANCEL";
    BlockType[BlockType["BLOCKTYPE_ORDER_EXECUTE"] = 12] = "BLOCKTYPE_ORDER_EXECUTE";
    BlockType[BlockType["BLOCKTYPE_CONTRACTEVENT_CANCEL"] = 13] = "BLOCKTYPE_CONTRACTEVENT_CANCEL";
})(BlockType || (BlockType = {}));
// Add methods to the enum
(function (BlockType) {
    function values() {
        return [
            BlockType.BLOCKTYPE_INITIAL,
            BlockType.BLOCKTYPE_TRANSFER,
            BlockType.BLOCKTYPE_REWARD,
            BlockType.BLOCKTYPE_TOKEN_CREATION,
            BlockType.BLOCKTYPE_USERDATA,
            BlockType.BLOCKTYPE_CONTRACT_EVENT,
            BlockType.BLOCKTYPE_GOVERNANCE,
            BlockType.BLOCKTYPE_FILE,
            BlockType.BLOCKTYPE_CONTRACT_EXECUTE,
            BlockType.BLOCKTYPE_CROSSTANGLE,
            BlockType.BLOCKTYPE_ORDER_OPEN,
            BlockType.BLOCKTYPE_ORDER_CANCEL,
            BlockType.BLOCKTYPE_ORDER_EXECUTE,
            BlockType.BLOCKTYPE_CONTRACTEVENT_CANCEL
        ];
    }
    BlockType.values = values;
    function ordinal(type) {
        return type;
    }
    BlockType.ordinal = ordinal;
    function getMaxBlockSize(type) {
        return getBlockTypeConfig(type).maxSize;
    }
    BlockType.getMaxBlockSize = getMaxBlockSize;
    function allowCoinbaseTransaction(type) {
        return getBlockTypeConfig(type).allowCoinbaseTransaction;
    }
    BlockType.allowCoinbaseTransaction = allowCoinbaseTransaction;
    function requiresCalculation(type) {
        return getBlockTypeConfig(type).requiresCalculation;
    }
    BlockType.requiresCalculation = requiresCalculation;
})(BlockType || (BlockType = {}));
function getBlockTypeConfig(type) {
    switch (type) {
        case BlockType.BLOCKTYPE_INITIAL:
            return { allowCoinbaseTransaction: false, maxSize: Number.MAX_SAFE_INTEGER, requiresCalculation: false };
        case BlockType.BLOCKTYPE_TRANSFER:
            return { allowCoinbaseTransaction: false, maxSize: NetworkParameters.MAX_DEFAULT_BLOCK_SIZE, requiresCalculation: false };
        case BlockType.BLOCKTYPE_REWARD:
            return { allowCoinbaseTransaction: false, maxSize: NetworkParameters.MAX_REWARD_BLOCK_SIZE, requiresCalculation: false };
        case BlockType.BLOCKTYPE_TOKEN_CREATION:
            return { allowCoinbaseTransaction: true, maxSize: NetworkParameters.MAX_DEFAULT_BLOCK_SIZE, requiresCalculation: false };
        case BlockType.BLOCKTYPE_USERDATA:
        case BlockType.BLOCKTYPE_CONTRACT_EVENT:
        case BlockType.BLOCKTYPE_GOVERNANCE:
        case BlockType.BLOCKTYPE_FILE:
        case BlockType.BLOCKTYPE_CONTRACT_EXECUTE:
        case BlockType.BLOCKTYPE_CROSSTANGLE:
        case BlockType.BLOCKTYPE_ORDER_OPEN:
        case BlockType.BLOCKTYPE_ORDER_CANCEL:
        case BlockType.BLOCKTYPE_ORDER_EXECUTE:
        case BlockType.BLOCKTYPE_CONTRACTEVENT_CANCEL:
            return { allowCoinbaseTransaction: false, maxSize: NetworkParameters.MAX_DEFAULT_BLOCK_SIZE, requiresCalculation: false };
        default:
            throw new Error('Unknown BlockType');
    }
}
export function allowCoinbaseTransaction(type) {
    return getBlockTypeConfig(type).allowCoinbaseTransaction;
}
export function getMaxBlockSize(type) {
    return getBlockTypeConfig(type).maxSize;
}
export function requiresCalculation(type) {
    return getBlockTypeConfig(type).requiresCalculation;
}
