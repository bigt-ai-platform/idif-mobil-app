var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
// Define a helper function to check array equality to avoid circular dependencies
function arraysEqual(a, b) {
    if (a.length !== b.length)
        return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i])
            return false;
    }
    return true;
}
export class Coin {
    static get ZERO() {
        if (Coin._ZERO === null) {
            Coin._ZERO = new Coin(0n, Coin.getDefaultTokenIdForConstants());
        }
        return Coin._ZERO;
    }
    static get COIN() {
        if (Coin._COIN === null) {
            Coin._COIN = new Coin(1000000n, Coin.getDefaultTokenIdForConstants());
        }
        return Coin._COIN;
    }
    static get SATOSHI() {
        if (Coin._SATOSHI === null) {
            Coin._SATOSHI = new Coin(1n, Coin.getDefaultTokenIdForConstants());
        }
        return Coin._SATOSHI;
    }
    static get NEGATIVE_SATOSHI() {
        if (Coin._NEGATIVE_SATOSHI === null) {
            Coin._NEGATIVE_SATOSHI = new Coin(-1n, Coin.getDefaultTokenIdForConstants());
        }
        return Coin._NEGATIVE_SATOSHI;
    }
    static get FEE_DEFAULT() {
        if (Coin._FEE_DEFAULT === null) {
            Coin._FEE_DEFAULT = new Coin(1000n, Coin.getDefaultTokenIdForConstants());
        }
        return Coin._FEE_DEFAULT;
    }
    // Internal method to get default token ID for constants initialization
    // This avoids circular dependency during module loading
    static getDefaultTokenIdForConstants() {
        const tokenString = "bc";
        const bytes = [];
        for (let i = 0; i < tokenString.length; i += 2) {
            bytes.push(parseInt(tokenString.substr(i, 2), 16));
        }
        return new Uint8Array(bytes);
    }
    constructor(satoshis, tokenid) {
        this.value = satoshis || 0n;
        // Convert tokenid to Buffer if it's a string
        if (typeof tokenid === "string") {
            // Handle base64 encoded strings
            if (/^[A-Za-z0-9+/=]+$/.test(tokenid)) {
                this.tokenid = Uint8Array.from(atob(tokenid), c => c.charCodeAt(0));
            }
            // Handle hex strings
            else if (/^[0-9a-fA-F]+$/.test(tokenid)) {
                const bytes = [];
                for (let i = 0; i < tokenid.length; i += 2) {
                    bytes.push(parseInt(tokenid.substr(i, 2), 16));
                }
                this.tokenid = new Uint8Array(bytes);
            }
            // Fallback to UTF-8
            else {
                this.tokenid = new TextEncoder().encode(tokenid);
            }
        }
        else {
            // Use the default token id directly to avoid circular dependency
            this.tokenid = tokenid || Coin.getDefaultTokenIdForConstants();
        }
    }
    stringToByteArray(str) {
        // Simple hex decoder to replace Utils.HEX.decode
        const bytes = [];
        for (let i = 0; i < str.length; i += 2) {
            bytes.push(parseInt(str.substr(i, 2), 16));
        }
        return new Uint8Array(bytes);
    }
    static fromJSON(json) {
        const coin = new Coin();
        // Handle both string and number representations for large values
        if (typeof json.value === 'string') {
            coin.value = BigInt(json.value);
        }
        else {
            // For number values, convert to string first to avoid precision loss
            coin.value = BigInt(json.value.toString());
        }
        if (json.tokenHex) {
            coin.tokenid = new Uint8Array(coin.stringToByteArray(json.tokenHex));
        }
        return coin;
    }
    static valueOf(satoshis, tokenid) {
        return new Coin(satoshis, tokenid || Coin.getDefaultTokenIdForConstants());
    }
    static valueOfString(satoshis, tokenid) {
        let tokenIdBuffer;
        if (tokenid) {
            const bytes = [];
            for (let i = 0; i < tokenid.length; i += 2) {
                bytes.push(parseInt(tokenid.substr(i, 2), 16));
            }
            tokenIdBuffer = new Uint8Array(bytes);
        }
        return new Coin(satoshis, tokenIdBuffer || Coin.getDefaultTokenIdForConstants());
    }
    static fromBigInteger(value, tokenid) {
        return new Coin(value, new Uint8Array(tokenid));
    }
    getValue() {
        return this.value;
    }
    setValue(value) {
        this.value = value;
    }
    getTokenHex() {
        return this.byteArrayToHex(this.tokenid);
    }
    byteArrayToHex(bytes) {
        return Array.from(bytes)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }
    add(value) {
        if (!arraysEqual(this.tokenid, value.tokenid)) {
            throw new Error("Token IDs must match for addition");
        }
        // Ensure both values are BigInt before addition
        const thisVal = BigInt(this.value);
        const valueVal = BigInt(value.value);
        const result = thisVal + valueVal;
        // Check for overflow - if both operands are positive and result is negative, we overflowed
        if (thisVal > 0n && valueVal > 0n && result < 0n) {
            throw new Error("Addition overflow");
        }
        // Check for underflow - if both operands are negative and result is positive, we underflowed
        if (thisVal < 0n && valueVal < 0n && result > 0n) {
            throw new Error("Addition underflow");
        }
        return new Coin(result, this.tokenid);
    }
    plus(value) {
        return this.add(value);
    }
    subtract(value) {
        if (!arraysEqual(this.tokenid, value.tokenid)) {
            throw new Error("Token IDs must match for subtraction");
        }
        const result = this.value - value.value;
        // Check for overflow - if minuend is positive, subtrahend is negative, and result is negative, we overflowed
        if (this.value > 0n && value.value < 0n && result < 0n) {
            throw new Error("Subtraction overflow");
        }
        // Check for underflow - if minuend is negative, subtrahend is positive, and result is positive, we underflowed
        if (this.value < 0n && value.value > 0n && result > 0n) {
            throw new Error("Subtraction underflow");
        }
        if (result > BigInt(Number.MAX_SAFE_INTEGER) ||
            result < BigInt(Number.MIN_SAFE_INTEGER)) {
            throw new Error("Result out of range");
        }
        return new Coin(result, this.tokenid);
    }
    minus(value) {
        return this.subtract(value);
    }
    multiply(factor) {
        if (typeof factor === "number")
            factor = BigInt(factor);
        // Check for overflow before multiplication
        if (this.value !== 0n && factor !== 0n) {
            const result = this.value * factor;
            // Check if we overflowed by seeing if division gives us back the original values
            if (result / factor !== this.value) {
                throw new Error("Multiplication overflow");
            }
            return new Coin(result, this.tokenid);
        }
        return new Coin(0n, this.tokenid);
    }
    times(factor) {
        return this.multiply(factor);
    }
    divideBy(divisor) {
        if (!arraysEqual(this.tokenid, divisor.tokenid)) {
            throw new Error("Token IDs must match for division");
        }
        return this.value / divisor.value;
    }
    divide(divisor) {
        if (typeof divisor === "number")
            divisor = BigInt(divisor);
        if (divisor === 0n) {
            throw new Error("Division by zero");
        }
        // Check for overflow before division
        const result = this.value / divisor;
        // Check if we overflowed by seeing if multiplication gives us back the original value
        // This isn't perfect but catches most cases
        if (result * divisor !== this.value && this.value !== 0n) {
            throw new Error("Division result out of range");
        }
        return new Coin(result, this.tokenid);
    }
    isPositive() {
        return this.signum() === 1;
    }
    isNegative() {
        return this.signum() === -1;
    }
    isZero() {
        return this.signum() === 0;
    }
    isBIG() {
        return arraysEqual(this.tokenid, Coin.getDefaultTokenIdForConstants());
    }
    isGreaterThan(other) {
        return this.compareTo(other) > 0;
    }
    isLessThan(other) {
        return this.compareTo(other) < 0;
    }
    signum() {
        return this.value > 0n ? 1 : this.value < 0n ? -1 : 0;
    }
    negate() {
        return new Coin(-this.value, this.tokenid);
    }
    toString() {
        return `[${this.value.toString()}:${this.getTokenHex()}]`;
    }
    hashCode() {
        const prime = 31;
        let result = 1;
        const tokenHex = Array.from(this.tokenid)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
        const valueStr = this.value.toString();
        result = prime * result + this.stringHashCode(tokenHex);
        result = prime * result + this.stringHashCode(valueStr);
        return result;
    }
    stringHashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = (hash << 5) - hash + char;
            hash |= 0; // Convert to 32bit integer
        }
        return hash;
    }
    equals(obj) {
        if (this === obj)
            return true;
        if (obj === null)
            return false;
        if (this.constructor !== obj.constructor)
            return false;
        const other = obj;
        return arraysEqual(this.tokenid, other.tokenid) && this.value === other.value;
    }
    compareTo(other) {
        if (this.value > other.value)
            return 1;
        if (this.value < other.value)
            return -1;
        return 0;
    }
    getTokenid() {
        return this.tokenid;
    }
    toJSON() {
        return {
            value: this.value.toString(),
            tokenid: Array.from(this.tokenid)
                .map(b => b.toString(16).padStart(2, '0'))
                .join(''),
        };
    }
}
Coin.serialVersionUID = 551802452657362699n;
// Define constants with lazy initialization to avoid circular dependencies during module loading
Coin._ZERO = null;
Coin._COIN = null;
Coin._SATOSHI = null;
Coin._NEGATIVE_SATOSHI = null;
Coin._FEE_DEFAULT = null;
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Coin.prototype, "value", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Coin.prototype, "tokenid", void 0);
