export class PredictionMarketOrders {
    /**
     * Plan an aggressive BUY of `amount` against the ask ladder (`asks`). Levels
     * are walked best (lowest price) first; the limit is the price of the deepest
     * level consumed, so the engine matches every level up to it.
     */
    static planBuy(asks, amount) {
        return PredictionMarketOrders.plan(asks, amount, (a, b) => (a < b ? -1 : a > b ? 1 : 0));
    }
    /**
     * Plan an aggressive SELL of `amount` against the bid ladder (`bids`). Levels
     * are walked best (highest price) first.
     */
    static planSell(bids, amount) {
        return PredictionMarketOrders.plan(bids, amount, (a, b) => (a > b ? -1 : a < b ? 1 : 0));
    }
    static plan(levels, amount, compare) {
        const usable = levels
            .filter((l) => l.amount > 0n && l.price > 0n)
            .sort((x, y) => compare(x.price, y.price));
        let available = 0n;
        for (const level of usable)
            available += level.amount;
        if (amount <= 0n) {
            return { price: 0n, filled: 0n, available, complete: false };
        }
        let remaining = amount;
        let limit = 0n;
        for (const level of usable) {
            limit = level.price;
            if (remaining <= level.amount) {
                remaining = 0n;
                break;
            }
            remaining -= level.amount;
        }
        const filled = amount - remaining;
        return { price: limit, filled, available, complete: remaining <= 0n };
    }
}
