export class PayMultiSignInfo {
    constructor() {
        this.payMultiSign = null;
        this.payMultiSignAddresses = [];
    }
    getPayMultiSign() {
        return this.payMultiSign;
    }
    setPayMultiSign(payMultiSign) {
        this.payMultiSign = payMultiSign;
    }
    getPayMultiSignAddresses() {
        return this.payMultiSignAddresses;
    }
    setPayMultiSignAddresses(payMultiSignAddresses) {
        this.payMultiSignAddresses = payMultiSignAddresses;
    }
}
