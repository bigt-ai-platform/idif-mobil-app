import { OrderdataResponse } from '../response/OrderdataResponse';
import { MarketOrderItemImpl } from '../ordermatch/MarketOrderItem';
import { NetworkParameters } from '../params/NetworkParameters';
import { PQKey } from '../crypto/pq/PQKey';
import { TokenType } from '../core/TokenType';
import { SignedDataWithTokenImpl } from '../core/SignedDataWithToken';
import { Wallet } from '../wallet/Wallet';
export declare class WalletUtil {
    static orderMap(orderdataResponse: OrderdataResponse, orderData: MarketOrderItemImpl[], params: NetworkParameters, buy: string, sell: string): void;
    static resetOrderList(orderList: MarketOrderItemImpl[]): MarketOrderItemImpl[];
    static signedTokenList(userKeys: PQKey[], tokenType: TokenType, serverurl: string): Promise<SignedDataWithTokenImpl[]>;
    private static signedTokenListAdd;
    private static getSignedKey;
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
    static searchOrder(wallet: Wallet, aesKey: any, address4search: string | null, state4search: string, isMine: boolean, serverUrl: string): Promise<MarketOrderItemImpl[]>;
    /**
     * Search for order tickers based on token ID
     * @param tokenid The token ID to search for
     * @param serverUrl The server URL to query
     * @returns List of order ticker data
     */
    static searchOrdersTicker(tokenid: string, serverUrl: string): Promise<Map<string, any>[]>;
    /**
     * Get order tickers from the server
     * @param requestParam The request parameters
     * @param ordertickers The list to populate with ticker data
     * @param serverUrl The server URL to query
     */
    private static getOrdersTicker;
    /**
     * Check if the given address belongs to the wallet keys
     * @param wallet The wallet instance
     * @param aesKey The encryption key
     * @param address The address to check
     * @returns True if the address belongs to the wallet, false otherwise
     */
    static checkCancel(wallet: Wallet, aesKey: any, address: string): Promise<boolean>;
    /**
     * Cancel an order
     * @param wallet The wallet instance
     * @param aesKey The encryption key
     * @param initialBlockHashHex The initial block hash of the order to cancel
     * @param address The address associated with the order
     * @param serverUrl The server URL to send the request to
     */
    static cancelOrder(wallet: Wallet, aesKey: any, initialBlockHashHex: string, address: string, serverUrl: string): Promise<void>;
    /**
     * Get localized token name based on the token name
     * @param tokenname The token name to check
     * @returns Localized name for CNY or USD tokens, empty string otherwise
     */
    static getLocalTokenName(tokenname: string): string;
}
//# sourceMappingURL=WalletUtil.d.ts.map