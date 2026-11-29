import { OrderRecord } from '../core/OrderRecord';
import { Token } from '../core/Token';
import { NetworkParameters } from '../params/NetworkParameters';
export interface MarketOrderItem {
    tokenName: string;
    type: string;
    price: number | null;
    orderRecord: OrderRecord;
    token: Token;
}
export declare class MarketOrderItemImpl implements MarketOrderItem {
    tokenName: string;
    type: string;
    price: number | null;
    orderRecord: OrderRecord;
    token: Token;
    constructor(tokenName: string, type: string, price: number | null, orderRecord: OrderRecord, token: Token);
    static build(orderRecord: OrderRecord, tokenNames: Map<string, Token> | null, params: NetworkParameters, buy: string, sell: string): MarketOrderItemImpl;
}
//# sourceMappingURL=MarketOrderItem.d.ts.map