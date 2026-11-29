export declare enum BlockType {
    BLOCKTYPE_INITIAL = 0,
    BLOCKTYPE_TRANSFER = 1,
    BLOCKTYPE_REWARD = 2,
    BLOCKTYPE_TOKEN_CREATION = 3,
    BLOCKTYPE_USERDATA = 4,
    BLOCKTYPE_CONTRACT_EVENT = 5,
    BLOCKTYPE_GOVERNANCE = 6,
    BLOCKTYPE_FILE = 7,
    BLOCKTYPE_CONTRACT_EXECUTE = 8,
    BLOCKTYPE_CROSSTANGLE = 9,
    BLOCKTYPE_ORDER_OPEN = 10,
    BLOCKTYPE_ORDER_CANCEL = 11,
    BLOCKTYPE_ORDER_EXECUTE = 12,
    BLOCKTYPE_CONTRACTEVENT_CANCEL = 13
}
export interface BlockTypeConfig {
    allowCoinbaseTransaction: boolean;
    maxSize: number;
    requiresCalculation: boolean;
}
export declare namespace BlockType {
    function values(): BlockType[];
    function ordinal(type: BlockType): number;
    function getMaxBlockSize(type: BlockType): number;
    function allowCoinbaseTransaction(type: BlockType): boolean;
    function requiresCalculation(type: BlockType): boolean;
}
export declare function allowCoinbaseTransaction(type: BlockType): boolean;
export declare function getMaxBlockSize(type: BlockType): number;
export declare function requiresCalculation(type: BlockType): boolean;
//# sourceMappingURL=BlockType.d.ts.map