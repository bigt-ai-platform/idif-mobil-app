export class AskBid {
    constructor() {
        this.tradesystem = null;
        this.eventTime = 0;
        this.symbol = null;
        this.askBestPrice = null; // Using string for BigDecimal
        this.askBestAmount = null; // Using string for BigDecimal
        this.bidBestPrice = null; // Using string for BigDecimal
        this.bidBestAmount = null; // Using string for BigDecimal
    }
    getTradesystem() {
        return this.tradesystem;
    }
    setTradesystem(tradesystem) {
        this.tradesystem = tradesystem;
    }
    getEventTime() {
        return this.eventTime;
    }
    setEventTime(eventTime) {
        this.eventTime = eventTime;
    }
    getSymbol() {
        return this.symbol;
    }
    setSymbol(symbol) {
        this.symbol = symbol;
    }
    getAskBestPrice() {
        return this.askBestPrice;
    }
    setAskBestPrice(askBestPrice) {
        this.askBestPrice = askBestPrice;
    }
    getAskBestAmount() {
        return this.askBestAmount;
    }
    setAskBestAmount(askBestAmount) {
        this.askBestAmount = askBestAmount;
    }
    getBidBestPrice() {
        return this.bidBestPrice;
    }
    setBidBestPrice(bidBestPrice) {
        this.bidBestPrice = bidBestPrice;
    }
    getBidBestAmount() {
        return this.bidBestAmount;
    }
    setBidBestAmount(bidBestAmount) {
        this.bidBestAmount = bidBestAmount;
    }
    toString() {
        return `AskBid [tradesystem=${this.tradesystem}, eventTime=${this.eventTime}, symbol=${this.symbol}` +
            `, askBestPrice=${this.askBestPrice}, askBestAmount=${this.askBestAmount}, bidBestPrice=${this.bidBestPrice}` +
            `, bidBestAmount=${this.bidBestAmount}]`;
    }
}
