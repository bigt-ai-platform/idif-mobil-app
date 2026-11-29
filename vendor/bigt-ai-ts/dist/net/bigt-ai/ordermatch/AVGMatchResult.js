import { MatchResult } from './MatchResult.js';
export class AVGMatchResult extends MatchResult {
    constructor() {
        super(...arguments);
        this.avgprice = null; // Using string for BigDecimal
        this.matchday = null;
        this.hignprice = 0;
        this.lowprice = 0;
    }
    getAvgprice() {
        return this.avgprice;
    }
    setAvgprice(avgprice) {
        this.avgprice = avgprice;
    }
    getMatchday() {
        return this.matchday;
    }
    setMatchday(matchday) {
        this.matchday = matchday;
    }
    getHignprice() {
        return this.hignprice;
    }
    setHignprice(hignprice) {
        this.hignprice = hignprice;
    }
    getLowprice() {
        return this.lowprice;
    }
    setLowprice(lowprice) {
        this.lowprice = lowprice;
    }
}
