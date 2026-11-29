import { OrderdataResponse } from '../response/OrderdataResponse.js';
import { MarketOrderItemImpl } from '../ordermatch/MarketOrderItem.js';
import { NetworkParameters } from '../params/NetworkParameters.js';
import { UTXO } from '../core/UTXO.js';
import { Token } from '../core/Token.js';
import { GetBalancesResponse } from '../response/GetBalancesResponse.js';
import { SignedDataWithTokenImpl } from '../core/SignedDataWithToken.js';
import { SignedDataClass } from '../apps/data/SignedData.js';
import { ECIESCoder } from '../crypto/ECIESCoder.js';
import { OkHttp3Util } from '../utils/OkHttp3Util.js';
import { ReqCmd } from '../params/ReqCmd.js';
import { Utils } from '../utils/Utils.js';
import { OrderTickerResponse } from '../response/OrderTickerResponse.js';
import { MatchLastdayResult } from '../ordermatch/MatchLastdayResult.js';
import { Sha256Hash } from '../core/Sha256Hash.js';
import { Json } from '../utils/Json.js';
import { OrderCancelInfo } from '../core/OrderCancelInfo.js';
import { Transaction } from '../core/Transaction.js';
import { BlockType } from '../core/BlockType.js';
import { Coin } from '../core/Coin.js';
import { CoinConstants } from '../core/CoinConstants.js';
import { FreeStandingTransactionOutput } from '../wallet/FreeStandingTransactionOutput.js';
export class WalletUtil {
    static orderMap(orderdataResponse, orderData, params, buy, sell) {
        const allOrders = orderdataResponse.getAllOrdersSorted();
        if (allOrders) {
            for (const orderRecord of allOrders) {
                const marketOrderItem = MarketOrderItemImpl.build(orderRecord, orderdataResponse.getTokennames(), params, buy, sell);
                orderData.push(marketOrderItem);
            }
        }
    }
    static resetOrderList(orderList) {
        const list = [];
        const orderMap = new Map();
        for (const map of orderList) {
            const tokenname = map.tokenName;
            const type = map.type;
            if (!orderMap.has(tokenname)) {
                orderMap.set(tokenname, new Map());
            }
            const subMap = orderMap.get(tokenname);
            if (!subMap.has(type)) {
                subMap.set(type, []);
            }
            subMap.get(type).push(map);
        }
        for (const [tokenname, subMap] of orderMap.entries()) {
            const buys = subMap.get("buy") || [];
            if (buys.length > 0) {
                buys.sort((order1, order2) => {
                    // Compare prices in descending order (highest first)
                    const price1 = order1.price ?? 0;
                    const price2 = order2.price ?? 0;
                    return price2 - price1;
                });
            }
            const sells = subMap.get("sell") || [];
            if (sells.length > 0) {
                sells.sort((order1, order2) => {
                    // Compare prices in ascending order (lowest first)
                    const price1 = order1.price ?? 0;
                    const price2 = order2.price ?? 0;
                    return price1 - price2;
                });
            }
            if ("BIG" === tokenname) {
                if (buys.length > 0) {
                    list.push(...buys);
                    if (sells.length > 0) {
                        list.push(...sells);
                    }
                }
                else {
                    if (sells.length > 0) {
                        list.push(...sells);
                    }
                }
            }
            else {
                if (buys.length > 0) {
                    list.push(...buys);
                    if (sells.length > 0) {
                        list.push(...sells);
                    }
                }
                else {
                    if (sells.length > 0) {
                        list.push(...sells);
                    }
                }
            }
        }
        return list;
    }
    /*
     * return all decrypted SignedData list of the given keys and token type
     */
    static async signedTokenList(userKeys, tokenType, serverurl) {
        const signedTokenList = [];
        const keys = [];
        for (const k of userKeys) {
            keys.push(Utils.HEX.encode(k.getPubKeyHash()));
        }
        const response = await OkHttp3Util.post(serverurl + ReqCmd.getBalances, new TextEncoder().encode(JSON.stringify(keys)));
        // Parse the response using Jackson ObjectMapper or standard JSON parsing
        // Since GetBalancesResponse has Jackson decorators, we might need to handle it properly
        const responseJson = JSON.parse(response);
        // Create a new GetBalancesResponse instance and populate it from the JSON
        const balancesResponse = new GetBalancesResponse();
        balancesResponse['outputs'] = responseJson.outputs?.map((utxo) => {
            // Create UTXO from JSON data
            return UTXO.fromJSONObject(utxo);
        }) || null;
        balancesResponse['balance'] = responseJson.balance || null;
        // Create the token names map
        const tokenMap = new Map();
        if (responseJson.tokennames) {
            Object.entries(responseJson.tokennames).forEach(([key, value]) => {
                const token = new Token();
                Object.assign(token, value);
                tokenMap.set(key, token);
            });
        }
        balancesResponse['tokennames'] = tokenMap;
        const outputs = balancesResponse.getOutputs();
        if (outputs) {
            for (const utxo of outputs) {
                const tokenMap = balancesResponse.getTokennames();
                if (tokenMap) {
                    const token = tokenMap.get(utxo.getTokenId());
                    // Compare the token type ordinal value (enum index)
                    // In the Java code: tokenType.ordinal() == token.getTokentype()
                    // In TypeScript, TokenType enum values are numeric starting from 0
                    // So tokenType is already the ordinal value
                    if (token && tokenType === token.getTokentype()) {
                        await WalletUtil.signedTokenListAdd(utxo, userKeys, token, signedTokenList);
                    }
                }
            }
        }
        return signedTokenList;
    }
    static async signedTokenListAdd(utxo, userkeys, token, signedTokenList) {
        if (!token || !token.getTokenKeyValues()) {
            return;
        }
        const tokenKeyValues = token.getTokenKeyValues();
        if (tokenKeyValues) {
            const keyValues = tokenKeyValues.getKeyvalues();
            if (keyValues) {
                for (const kvtemp of keyValues) {
                    const signerKey = WalletUtil.getSignedKey(userkeys, kvtemp.getKey());
                    if (signerKey) {
                        const decryptedPayload = await ECIESCoder.decrypt(signerKey.getPrivKeyBytes(), Utils.HEX.decode(kvtemp.getValue()));
                        const signedData = SignedDataClass.parse(decryptedPayload);
                        signedTokenList.push(new SignedDataWithTokenImpl(signedData, token));
                        break; // Exit after first successful decryption
                    }
                }
            }
        }
    }
    static getSignedKey(userkeys, pubKey) {
        for (const userkey of userkeys) {
            if (userkey.getPublicKeyAsHex() === pubKey) {
                return userkey;
            }
        }
        return null;
    }
    /**
     * Search for orders based on address and state
     * @param wallet The wallet instance
     * @param aesKey The encryption key
     * @param address4search The address to search for
     * @param state4search The state to filter by ("publish" for active orders, other values for completed/cancelled)
     * @param isMine Whether to include orders from the user's own keys
     * @param serverUrl The server URL to query
     * @returns List of MarketOrderItemImpl matching the criteria
     */
    static async searchOrder(wallet, aesKey, address4search, state4search = "publish", isMine = true, serverUrl) {
        try {
            const orderList = [];
            const address = [];
            if (address4search && address4search.trim() !== "") {
                address.push(address4search);
            }
            const matched = state4search === "publish";
            if (isMine) {
                const walletKeys = await wallet.walletKeys(aesKey);
                for (const ecKey of walletKeys) {
                    address.push(ecKey.toAddressWithParams(wallet.params).toString());
                }
            }
            const requestParam = {};
            requestParam.spent = matched ? "false" : "true";
            requestParam.addresses = address;
            const response0 = await OkHttp3Util.post(serverUrl + ReqCmd.getOrders, new TextEncoder().encode(JSON.stringify(requestParam)));
            const orderdataResponse = Json.jsonmapper().parse(response0, {
                mainCreator: () => [OrderdataResponse]
            });
            WalletUtil.orderMap(orderdataResponse, orderList, wallet.params, "buy", "sell");
            if (orderList && orderList.length > 0) {
                return WalletUtil.resetOrderList(orderList);
            }
            return orderList;
        }
        catch (error) {
            console.error("Error in searchOrder:", error);
            throw error;
        }
    }
    /**
     * Search for order tickers based on token ID
     * @param tokenid The token ID to search for
     * @param serverUrl The server URL to query
     * @returns List of order ticker data
     */
    static async searchOrdersTicker(tokenid, serverUrl) {
        try {
            const tokenids = [tokenid];
            const requestParam = {};
            requestParam.tokenids = tokenids;
            const ordersTickerList = [];
            await WalletUtil.getOrdersTicker(requestParam, ordersTickerList, serverUrl);
            return ordersTickerList;
        }
        catch (error) {
            console.error("Error in searchOrdersTicker:", error);
            throw error;
        }
    }
    /**
     * Get order tickers from the server
     * @param requestParam The request parameters
     * @param ordertickers The list to populate with ticker data
     * @param serverUrl The server URL to query
     */
    static async getOrdersTicker(requestParam, ordertickers, serverUrl) {
        const response0 = await OkHttp3Util.post(serverUrl + ReqCmd.getOrdersTicker, new TextEncoder().encode(JSON.stringify(requestParam)));
        const orderTickerResponse = Json.jsonmapper().parse(response0, {
            mainCreator: () => [OrderTickerResponse, MatchLastdayResult]
        });
        const tickers = orderTickerResponse.getTickers();
        if (tickers) {
            for (const matchResult of tickers) {
                const map = new Map();
                map.set("price", matchResult.getPrice());
                map.set("tokenid", matchResult.getTokenid());
                map.set("inserttime", new Date(matchResult.getInserttime()).toISOString());
                map.set("executedQuantity", matchResult.getExecutedQuantity());
                ordertickers.push(map);
            }
        }
    }
    /**
     * Check if the given address belongs to the wallet keys
     * @param wallet The wallet instance
     * @param aesKey The encryption key
     * @param address The address to check
     * @returns True if the address belongs to the wallet, false otherwise
     */
    static async checkCancel(wallet, aesKey, address) {
        try {
            const keys = await wallet.walletKeys(aesKey);
            for (const ecKey of keys) {
                if (address === ecKey.toAddress().toHex()) {
                    return true;
                }
            }
            return false;
        }
        catch (error) {
            console.error("Error in checkCancel:", error);
            throw error;
        }
    }
    /**
     * Cancel an order
     * @param wallet The wallet instance
     * @param aesKey The encryption key
     * @param initialBlockHashHex The initial block hash of the order to cancel
     * @param address The address associated with the order
     * @param serverUrl The server URL to send the request to
     */
    static async cancelOrder(wallet, aesKey, initialBlockHashHex, address, serverUrl) {
        try {
            wallet.setServerURL(serverUrl);
            const hash = Sha256Hash.wrap(Utils.HEX.decode(initialBlockHashHex));
            let legitimatingKey = null;
            const keys = await wallet.walletKeys(aesKey);
            for (const ecKey of keys) {
                if (address === ecKey.toAddressWithParams(wallet.params).toString()) {
                    legitimatingKey = ecKey;
                    break;
                }
            }
            if (legitimatingKey) {
                const orderCancelInfo = new OrderCancelInfo(hash);
                // Create a transaction to cancel the order
                const tx = new Transaction(wallet.params);
                tx.setMemo("cancel order");
                tx.setData(orderCancelInfo.toByteArray());
                // Add inputs and outputs similar to other transactions
                const utxos = await wallet.calculateAllSpendCandidatesUTXO(aesKey, false);
                // Find an appropriate UTXO to fund the transaction
                let foundUtxo = false;
                for (const utxo of utxos) {
                    const beneficiary = (await wallet.getECKey(aesKey, utxo.getAddress()));
                    tx.addInput2(utxo.getBlockHash(), new FreeStandingTransactionOutput(wallet.params, utxo));
                    // Add a small output for change if needed
                    const fee = Coin.valueOf(CoinConstants.FEE_DEFAULT.getValue(), NetworkParameters.getBIGT_AI_TOKENID());
                    if (utxo.getValue().compareTo(fee) > 0) {
                        const changeValue = utxo.getValue().subtract(fee);
                        if (changeValue.getValue() > BigInt(0)) {
                            tx.addOutputEckey(changeValue, beneficiary);
                        }
                    }
                    foundUtxo = true;
                    break;
                }
                if (!foundUtxo) {
                    throw new Error("No UTXOs available to fund the cancel order transaction");
                }
                // Sign the transaction
                await wallet.signTransaction(tx, aesKey, "THROW");
                // Get the current tip block to inherit the correct difficulty target and other parameters
                const tipBlock = await wallet.getTip();
                // Create a new block based on the tip block to ensure correct difficulty target
                const block = await wallet.getTip();
                block.addTransaction(tx);
                block.setBlockType(BlockType.BLOCKTYPE_ORDER_CANCEL);
                // Post the block to the network
                await OkHttp3Util.post(serverUrl + ReqCmd.saveBlock, new Uint8Array(block.bitcoinSerialize()));
            }
            else {
                throw new Error("No matching key found for the given address");
            }
        }
        catch (error) {
            console.error("Error in cancelOrder:", error);
            throw error;
        }
    }
    /**
     * Get localized token name based on the token name
     * @param tokenname The token name to check
     * @returns Localized name for CNY or USD tokens, empty string otherwise
     */
    static getLocalTokenName(tokenname) {
        if (tokenname.includes("cny@etf.com")) {
            // In a real implementation, you would return the localized message
            // For now, we'll return a placeholder
            return "CNY"; // Placeholder for getLocalMessage(Currencylist.CNY)
        }
        if (tokenname.includes("usd@etf.com")) {
            // In a real implementation, you would return the localized message
            // For now, we'll return a placeholder
            return "USD"; // Placeholder for getLocalMessage(Currencylist.USD)
        }
        return "";
    }
}
