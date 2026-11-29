var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DataClass } from './DataClass.js';
import { UTXO } from './UTXO.js';
import { OrderRecord } from './OrderRecord.js';
import { ContractEventRecord } from './ContractEventRecord.js';
import { NetworkParameters } from '../params/NetworkParameters.js';
import { Utils } from '../utils/Utils.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import jackson_jsDefault from 'jackson-js';
const { JsonProperty, JsonClassType } = jackson_jsDefault;
export class Tokensums extends DataClass {
    constructor() {
        super(...arguments);
        this.tokenid = null;
        this.initial = 0n;
        this.unspent = 0n;
        this.order = 0n;
        this.contract = 0n;
        this.utxos = [];
        this.orders = [];
        this.contracts = [];
    }
    calculate() {
        this.calcOutputs();
        this.ordersum();
        this.contractsum();
    }
    calcOutputs() {
        for (const u of this.utxos) {
            if (u.isConfirmed() && !u.isSpent()) {
                const valueObj = u.getValue();
                if (valueObj !== null) {
                    this.unspent = this.unspent + BigInt(valueObj.getValue().toString());
                }
            }
        }
    }
    ordersum() {
        for (const orderRecord of this.orders) {
            if (orderRecord.getOfferTokenid() === this.tokenid) {
                this.order = this.order + BigInt(orderRecord.getOfferValue().toString());
            }
        }
    }
    contractsum() {
        for (const c of this.contracts) {
            if (c.getTargetTokenid() === this.tokenid) {
                this.contract = this.contract + (c.getTargetValue() ?? 0n);
            }
        }
    }
    toString() {
        return `Tokensums [ \n tokenid=${this.tokenid},  \n initial=${this.initial}, \n unspent UTXO=${this.unspent}` +
            `, \n order=${this.order}` +
            `, \n contract=${this.contract}` +
            ` \n unspentUTXO.add(order).add(contract) = ${this.unspent + this.order + this.contract}]`;
    }
    check() {
        if (NetworkParameters.BIGT_AI_TOKENID_STRING === this.tokenid) {
            //fee payment, only create reward block will fee to miner
            return this.initial >= (this.unspent + this.order + this.contract);
        }
        else {
            return this.initial === (this.unspent + this.order + this.contract);
        }
    }
    toByteArray() {
        const dos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            dos.writeBytes(superBytes, 0, superBytes.length);
            dos.writeNBytesString(this.tokenid ?? "");
            const initialBytes = new Uint8Array(Utils.bigIntToBytes(this.initial));
            dos.writeBytes(initialBytes, 0, initialBytes.length);
            const unspentBytes = new Uint8Array(Utils.bigIntToBytes(this.unspent));
            dos.writeBytes(unspentBytes, 0, unspentBytes.length);
            const orderBytes = new Uint8Array(Utils.bigIntToBytes(this.order));
            dos.writeBytes(orderBytes, 0, orderBytes.length);
            dos.writeInt(this.utxos.length);
            for (const c of this.utxos) {
                const bytes = new Uint8Array(c.toByteArray());
                dos.writeBytes(bytes, 0, bytes.length);
            }
            dos.writeInt(this.orders.length);
            for (const c of this.orders) {
                const bytes = new Uint8Array(c.toByteArray());
                dos.writeBytes(bytes, 0, bytes.length);
            }
            dos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return dos.toByteArray();
    }
    unspentOrderSum() {
        return this.unspent + this.order;
    }
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getInitial() {
        return this.initial;
    }
    setInitial(initial) {
        this.initial = initial;
    }
    getUnspent() {
        return this.unspent;
    }
    setUnspent(unspent) {
        this.unspent = unspent;
    }
    getOrder() {
        return this.order;
    }
    setOrder(order) {
        this.order = order;
    }
    getUtxos() {
        return this.utxos;
    }
    setUtxos(utxos) {
        this.utxos = utxos;
    }
    getOrders() {
        return this.orders;
    }
    setOrders(orders) {
        this.orders = orders;
    }
    getContract() {
        return this.contract;
    }
    setContract(contract) {
        this.contract = contract;
    }
    getContracts() {
        return this.contracts;
    }
    setContracts(contracts) {
        this.contracts = contracts;
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Tokensums.prototype, "tokenid", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Tokensums.prototype, "initial", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Tokensums.prototype, "unspent", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Tokensums.prototype, "order", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", BigInt)
], Tokensums.prototype, "contract", void 0);
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Array, [UTXO]] }),
    __metadata("design:type", Array)
], Tokensums.prototype, "utxos", void 0);
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Array, [OrderRecord]] }),
    __metadata("design:type", Array)
], Tokensums.prototype, "orders", void 0);
__decorate([
    JsonProperty(),
    JsonClassType({ type: () => [Array, [ContractEventRecord]] }),
    __metadata("design:type", Array)
], Tokensums.prototype, "contracts", void 0);
