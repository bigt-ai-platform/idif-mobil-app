export class TradePair {
    constructor(orderToken, orderBaseToken) {
        this.orderToken = orderToken;
        this.orderBaseToken = orderBaseToken;
        this.paar = orderToken + orderBaseToken;
    }
    hashCode() {
        const prime = 31;
        let result = 1;
        result = prime * result + (this.orderBaseToken == null ? 0 : this.stringHashCode(this.orderBaseToken));
        result = prime * result + (this.orderToken == null ? 0 : this.stringHashCode(this.orderToken));
        result = prime * result + (this.paar == null ? 0 : this.stringHashCode(this.paar));
        return result;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (obj == null || this.constructor !== obj.constructor)
            return false;
        const other = obj;
        if (this.orderBaseToken == null) {
            if (other.orderBaseToken != null)
                return false;
        }
        else if (this.orderBaseToken !== other.orderBaseToken)
            return false;
        if (this.orderToken == null) {
            if (other.orderToken != null)
                return false;
        }
        else if (this.orderToken !== other.orderToken)
            return false;
        if (this.paar == null) {
            if (other.paar != null)
                return false;
        }
        else if (this.paar !== other.paar)
            return false;
        return true;
    }
    getOrderToken() {
        return this.orderToken;
    }
    setOrderToken(orderToken) {
        this.orderToken = orderToken;
    }
    getOrderBaseToken() {
        return this.orderBaseToken;
    }
    setOrderBaseToken(orderBaseToken) {
        this.orderBaseToken = orderBaseToken;
    }
    getPaar() {
        return this.paar;
    }
    setPaar(paar) {
        this.paar = paar;
    }
    compareTo(other) {
        return this.getPaar().localeCompare(other.getPaar());
    }
    stringHashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0; // Convert to 32bit integer
        }
        return hash;
    }
    toString() {
        return `TradePair [orderToken=${this.orderToken}, orderBaseToken=${this.orderBaseToken}]`;
    }
}
