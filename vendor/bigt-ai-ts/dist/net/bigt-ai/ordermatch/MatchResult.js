export class MatchResult {
    constructor(txhash, tokenid, basetokenid, price, executedQuantity, inserttime) {
        this.price = 0;
        this.executedQuantity = 0;
        this.txhash = null;
        this.tokenid = null;
        this.basetokenid = null;
        this.inserttime = 0;
        if (txhash)
            this.txhash = txhash;
        if (tokenid)
            this.tokenid = tokenid;
        if (basetokenid)
            this.basetokenid = basetokenid;
        if (price !== undefined)
            this.price = price;
        if (executedQuantity !== undefined)
            this.executedQuantity = executedQuantity;
        if (inserttime !== undefined)
            this.inserttime = inserttime;
    }
    getPrice() {
        return this.price;
    }
    setPrice(price) {
        this.price = price;
    }
    getExecutedQuantity() {
        return this.executedQuantity;
    }
    setExecutedQuantity(executedQuantity) {
        this.executedQuantity = executedQuantity;
    }
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getInserttime() {
        return this.inserttime;
    }
    setInserttime(inserttime) {
        this.inserttime = inserttime;
    }
    getTxhash() {
        return this.txhash;
    }
    setTxhash(txhash) {
        this.txhash = txhash;
    }
    getBasetokenid() {
        return this.basetokenid;
    }
    setBasetokenid(basetokenid) {
        this.basetokenid = basetokenid;
    }
    toString() {
        return `MatchResult [price=${this.price}, executedQuantity=${this.executedQuantity}, txhash=${this.txhash}` +
            `, tokenid=${this.tokenid}, basetokenid=${this.basetokenid}, inserttime=${this.inserttime}]`;
    }
}
