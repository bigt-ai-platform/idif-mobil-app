import { Token } from '../core/Token.js';
// Implementation class for MarketOrderItem
export class MarketOrderItemImpl {
    constructor(tokenName, type, price, orderRecord, token) {
        this.tokenName = tokenName;
        this.type = type;
        this.price = price;
        this.orderRecord = orderRecord;
        this.token = token;
    }
    static build(orderRecord, tokenNames, params, buy, sell) {
        // Determine token name and type based on the order record
        let tokenName = '';
        let type = '';
        // Determine the token name based on the order record
        if (orderRecord.getSide()?.toString() === 'BUY') {
            // For buy orders, use the target token
            const targetTokenId = orderRecord.getTargetTokenid();
            if (targetTokenId && tokenNames) {
                const token = tokenNames.get(targetTokenId);
                if (token) {
                    tokenName = token.getTokenname() || targetTokenId;
                }
            }
        }
        else {
            // For sell orders, use the offer token
            const offerTokenId = orderRecord.getOfferTokenid();
            if (offerTokenId && tokenNames) {
                const token = tokenNames.get(offerTokenId);
                if (token) {
                    tokenName = token.getTokenname() || offerTokenId;
                }
            }
        }
        // Determine if this is a buy or sell order based on the side
        type = orderRecord.getSide()?.toString() === 'BUY' ? 'buy' : 'sell';
        // Get the appropriate token for the order
        let token;
        if (orderRecord.getSide()?.toString() === 'BUY') {
            const targetTokenId = orderRecord.getTargetTokenid();
            token = (targetTokenId && tokenNames) ? (tokenNames.get(targetTokenId) || new Token()) : new Token();
        }
        else {
            const offerTokenId = orderRecord.getOfferTokenid();
            token = (offerTokenId && tokenNames) ? (tokenNames.get(offerTokenId) || new Token()) : new Token();
        }
        return new MarketOrderItemImpl(tokenName, type, orderRecord.getPrice(), orderRecord, token);
    }
}
