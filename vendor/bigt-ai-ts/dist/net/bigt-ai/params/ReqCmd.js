// Enum for request commands, adapted from Java: net.bigt-ai.params.ReqCmd
export var ReqCmd;
(function (ReqCmd) {
    // Block
    ReqCmd["saveBlock"] = "saveBlock";
    ReqCmd["getBlockByHash"] = "getBlockByHash";
    ReqCmd["findBlockEvaluation"] = "findBlockEvaluation";
    ReqCmd["searchBlockByBlockHashs"] = "searchBlockByBlockHashs";
    ReqCmd["batchBlock"] = "batchBlock";
    ReqCmd["blockEvaluationFromHashs"] = "blockEvaluationFromHashs";
    ReqCmd["getTip"] = "getTip";
    ReqCmd["adjustHeight"] = "adjustHeight";
    ReqCmd["findRetryBlocks"] = "findRetryBlocks";
    // Chain
    ReqCmd["getChainNumber"] = "getChainNumber";
    ReqCmd["getAllConfirmedReward"] = "getAllConfirmedReward";
    ReqCmd["blocksFromChainLength"] = "blocksFromChainLength";
    ReqCmd["blocksFromNonChainHeight"] = "blocksFromNonChainHeight";
    // Token
    ReqCmd["searchTokens"] = "searchTokens";
    ReqCmd["getTokenById"] = "getTokenById";
    ReqCmd["getTokenIndex"] = "getTokenIndex";
    ReqCmd["getTokenSignByAddress"] = "getTokenSignByAddress";
    ReqCmd["searchExchangeTokens"] = "searchExchangeTokens";
    ReqCmd["searchTokenDomain"] = "searchTokenDomain";
    ReqCmd["searchWebTokens"] = "searchWebTokens";
    ReqCmd["searchContractTokens"] = "searchContractTokens";
    ReqCmd["getTokenSignByTokenid"] = "getTokenSignByTokenid";
    ReqCmd["signToken"] = "signToken";
    ReqCmd["getTokenSigns"] = "getTokenSigns";
    ReqCmd["getTokenPermissionedAddresses"] = "getTokenPermissionedAddresses";
    ReqCmd["getDomainNameBlockHash"] = "getDomainNameBlockHash";
    // Block Order
    ReqCmd["getOrders"] = "getOrders";
    ReqCmd["getOrdersTicker"] = "getOrdersTicker";
    // Outputs
    ReqCmd["getOutputByKey"] = "getOutputByKey";
    ReqCmd["getOutputs"] = "getOutputs";
    ReqCmd["getOutputsHistory"] = "getOutputsHistory";
    ReqCmd["outputsOfTokenid"] = "outputsOfTokenid";
    ReqCmd["getBalances"] = "getBalances";
    ReqCmd["outputsByBlockhash"] = "outputsByBlockhash";
    ReqCmd["getAccountBalances"] = "getAccountBalances";
    // payment
    ReqCmd["launchPayMultiSign"] = "launchPayMultiSign";
    ReqCmd["payMultiSign"] = "payMultiSign";
    ReqCmd["getPayMultiSignList"] = "getPayMultiSignList";
    ReqCmd["getPayMultiSignAddressList"] = "getPayMultiSignAddressList";
    ReqCmd["payMultiSignDetails"] = "payMultiSignDetails";
    // user data
    ReqCmd["getUserData"] = "getUserData";
    ReqCmd["userDataList"] = "userDataList";
    // subtangle
    ReqCmd["regSubtangle"] = "regSubtangle";
    ReqCmd["updateSubtangle"] = "updateSubtangle";
    ReqCmd["getSessionRandomNum"] = "getSessionRandomNum";
    // permissioned
    ReqCmd["addAccessGrant"] = "addAccessGrant";
    ReqCmd["deleteAccessGrant"] = "deleteAccessGrant";
    // check point value
    ReqCmd["getCheckPoint"] = "getCheckPoint";
    ReqCmd["submitTransaction"] = "submitTransaction";
    ReqCmd["submitTransactions"] = "submitTransactions";
})(ReqCmd || (ReqCmd = {}));
