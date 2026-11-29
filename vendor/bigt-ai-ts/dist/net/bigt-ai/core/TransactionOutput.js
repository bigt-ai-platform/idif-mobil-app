/*******************************************************************************
 *  Copyright   2018  Inasset GmbH.
 *
 *******************************************************************************/
/*
 * Copyright 2011 Google Inc.
 * Copyright 2014 Andreas Schildbach
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
/**
 * TransactionOutput class
 *
 * NOTE: This class uses lazy initialization for Coin constants to avoid circular dependencies
 * during module loading. Always use CoinConstants.[CONSTANT_NAME] instead of direct Coin
 * static properties when possible.
 *
 * For circular dependency avoidance, this class uses dynamic imports via bigt-ai-wrapper
 * which are initialized only when needed.
 */
import { ChildMessage } from "./ChildMessage.js";
import { ScriptBuilder } from "../script/ScriptBuilder.js";
import { ScriptHelper } from "../script/ScriptHelper.js";
import { Coin } from "./Coin.js";
import { CoinConstants } from "./CoinConstants.js";
import { Sha256Hash } from "./Sha256Hash.js";
import { Utils } from "./Utils.js";
import { VarInt } from "./VarInt.js";
import { Preconditions } from "../utils/Preconditions.js";
import { TransactionOutPoint } from "./TransactionOutPoint.js";
import { BigIntegerConverter, bytesToBigInt } from "./BigIntegerConverter.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
const { checkArgument, checkNotNull, checkState } = Preconditions;
/**
 * <p>
 * A transaction represents the movement of coins from some addresses to some
 * other addresses.
 * </p>
 *
 * <p>
 * Transactions are the fundamental atoms and have many powerful features.
 * </p>
 *
 * <p>
 * Instances of this class are not safe for use by multiple threads.
 * </p>
 */
export class TransactionOutput extends ChildMessage {
    constructor(params, parent, value, scriptBytes) {
        super(params);
        // The script bytes are parsed and turned into a Script on demand.
        this.scriptPubKey = null;
        // These fields are not Bitcoin serialized. They are used for tracking
        // purposes in our wallet
        // only. If set to true, this output is counted towards our balance. If
        // false and spentBy is null the tx output
        // was owned by us and was sent to somebody else. If false and spentBy is
        // set it means this output was owned by
        // us and used in one of our own transactions (eg, because it is a change
        // output).
        this.availableForSpending = true;
        this.spentBy = null;
        this.scriptLen = 0;
        this.tokenLen = 0;
        this.description = null;
        // Negative values obviously make no sense, except for -1 which is used
        // as a sentinel value when calculating
        // SIGHASH_SINGLE signatures, so unfortunately we have to allow that
        // here.
        // Using CoinConstants.NEGATIVE_SATOSHI with lazy initialization to avoid circular dependency
        const negativeSatoshi = CoinConstants.NEGATIVE_SATOSHI;
        checkArgument(value.signum() >= 0 || value.equals(negativeSatoshi), "Negative values not allowed");
        // checkArgument(!params.hasMaxMoney() ||
        // value.compareTo(params.getMaxMoney()) <= 0, "Values larger than
        // MAX_MONEY not allowed");
        this.value = value;
        this.scriptBytes = scriptBytes;
        this.setParent(parent);
        this.availableForSpending = true;
        this.length =
            this.value.getTokenid().length +
                VarInt.sizeOf(this.value.getTokenid().length) +
                VarInt.sizeOf(scriptBytes.length) +
                scriptBytes.length +
                VarInt.sizeOf(this.value.getValue().toString().length) +
                this.value.getValue().toString().length;
    }
    /**
     * Deserializes a transaction output message. This is usually part of a
     * transaction message.
     *
     * @param params
     *            NetworkParameters object.
     * @param payload
     *            Bitcoin protocol formatted byte array containing message
     *            content.
     * @param offset
     *            The location of the first payload byte within the array.
     * @param serializer
     *            the serializer to use for this message.
     * @throws ProtocolException
     */
    static fromTransactionOutput(params, parent, payload, offset, serializer) {
        // Using CoinConstants.ZERO which has lazy initialization to avoid circular dependency
        const zeroCoin = CoinConstants.ZERO;
        const a = new TransactionOutput(params, parent, zeroCoin, new Uint8Array(0));
        a.setValues5(params, payload, offset, serializer, TransactionOutput.UNKNOWN_LENGTH);
        a.setParent(parent);
        a.availableForSpending = true;
        return a;
    }
    /**
     * Creates an output that sends 'value' to the given address (public key
     * hash). The amount should be created with something like
     * {@link Coin#valueOf(int, int)}. Typically you would use
     * {@link Transaction#addOutput(Coin, Address)} instead of creating a
     * TransactionOutput directly.
     */
    static fromAddress(params, parent, value, to) {
        const script = ScriptBuilder.createOutputScript(to);
        return new TransactionOutput(params, parent, value, script.getProgram());
    }
    /**
     * Creates an output that sends 'value' to the given public key using a
     * simple CHECKSIG script (no addresses). The amount should be created with
     * something like {@link Coin#valueOf(int, int)}. Typically you would use
     * {@link Transaction#addOutput(Coin, PQKey)} instead of creating an output
     * directly.
     */
    static fromCoinKey(params, parent, value, to) {
        const script = ScriptBuilder.createOutputScript(to);
        return new TransactionOutput(params, parent, value, script.getProgram());
    }
    getScriptPubKey() {
        if (this.scriptPubKey === null) {
            this.scriptPubKey = ScriptHelper.fromBytes(this.scriptBytes);
        }
        return this.scriptPubKey;
    }
    /**
     * <p>
     * If the output script pays to an address as in
     * <a href="https://bitcoin.org/en/developer-guide#term-p2pkh"> P2PKH</a>,
     * return the address of the receiver, i.e., a base58 encoded hash of the
     * public key in the script.
     * </p>
     *
     * @param networkParameters
     *            needed to specify an address
     * @return null, if the output script is not the form <i>OP_DUP OP_HASH160
     *         <PubkeyHash> OP_EQUALVERIFY OP_CHECKSIG</i>, i.e., not P2PKH
     * @return an address made out of the public key hash
     */
    getAddressFromP2PKHScript(networkParameters) {
        const scriptPubKey = this.getScriptPubKey();
        if (scriptPubKey.isSentToAddress())
            return scriptPubKey.getToAddress(networkParameters);
        return null;
    }
    /**
     * <p>
     * If the output script pays to a redeem script, return the address of the
     * redeem script as described by, i.e., a base58 encoding of [one-byte
     * version][20-byte hash][4-byte checksum], where the 20-byte hash refers to
     * the redeem script.
     * </p>
     *
     * <p>
     * P2SH is described by <a href=
     * "https://github.com/bitcoin/bips/blob/master/bip-0016.mediawiki">BIP
     * 16</a> and
     * <a href="https://bitcoin.org/en/developer-guide#p2sh-scripts">documented
     * in the Bitcoin Developer Guide</a>.
     * </p>
     *
     * @param networkParameters
     *            needed to specify an address
     * @return null if the output script does not pay to a script hash
     * @return an address that belongs to the redeem script
     */
    getAddressFromP2SH(networkParameters) {
        const scriptPubKey = this.getScriptPubKey();
        if (scriptPubKey.isPayToScriptHash())
            return scriptPubKey.getToAddress(networkParameters);
        return null;
    }
    parse() {
        if (!this.payload)
            throw new Error("Payload is null");
        const vlen = this.readVarInt();
        const valueBytes = this.readBytes(vlen);
        const valueBigInt = bytesToBigInt(valueBytes);
        // Read tokenid length
        this.tokenLen = this.readVarInt();
        const tokenid = this.readBytes(this.tokenLen);
        // Create the Coin with the parsed value and tokenid
        this.value = Coin.valueOf(valueBigInt, new Uint8Array(tokenid));
        // Read script length
        this.scriptLen = this.readVarInt();
        this.scriptBytes = this.readBytes(this.scriptLen);
        this.length = this.cursor - this.offset;
    }
    bitcoinSerializeToStream(stream) {
        checkNotNull(this.scriptBytes);
        const valuebytes = new BigIntegerConverter(this.value.getValue()).toByteArray();
        stream.write(new VarInt(valuebytes.length).encode());
        stream.write(valuebytes);
        // Write the tokenid with length prefix
        const tokenid = this.value.getTokenid();
        stream.write(new VarInt(tokenid.length).encode());
        stream.write(tokenid);
        // Write the script with length prefix
        stream.write(new VarInt(this.scriptBytes.length).encode());
        stream.write(this.scriptBytes);
    }
    /**
     * Returns the value of this output. This is the amount of currency that the
     * destination address receives.
     */
    getValue() {
        return this.value;
    }
    /**
     * Sets the value of this output.
     */
    setValue(value) {
        checkNotNull(value);
        this.unCache();
        this.value = value;
    }
    /**
     * Gets the index of this output in the parent transaction, or throws if
     * this output is free standing. Iterates over the parents list to discover
     * this.
     */
    getIndex() {
        const outputs = this.getParentTransaction().getOutputs();
        for (let i = 0; i < outputs.length; i++) {
            if (outputs[i] === this)
                return i;
        }
        throw new Error("Output linked to wrong parent transaction?");
    }
    /**
     * Sets this objects availableForSpending flag to false and the spentBy
     * pointer to the given input. If the input is null, it means this output
     * was signed over to somebody else rather than one of our own keys.
     *
     * @throws IllegalStateException
     *             if the transaction was already marked as spent.
     */
    markAsSpent(input) {
        checkState(this.availableForSpending);
        this.availableForSpending = false;
        this.spentBy = input;
        if (this.parent !== null)
            console.debug(`Marked ${this.getParentTransactionHash()}:${this.getIndex()} as spent by ${input}`);
        else
            console.debug(`Marked floating output as spent by ${input}`);
    }
    /**
     * Resets the spent pointer / availableForSpending flag to null.
     */
    markAsUnspent() {
        if (this.parent !== null)
            console.debug(`Un-marked ${this.getParentTransactionHash()}:${this.getIndex()} as spent by ${this.spentBy}`);
        else
            console.debug(`Un-marked floating output as spent by ${this.spentBy}`);
        this.availableForSpending = true;
        this.spentBy = null;
    }
    /**
     * Returns whether {@link TransactionOutput#markAsSpent(TransactionInput)}
     * has been called on this class. A {@link Wallet} will mark a transaction
     * output as spent once it sees a transaction input that is connected to it.
     * Note that this flag can be false when an output has in fact been spent
     * according to the rest of the network if the spending transaction wasn't
     * downloaded yet, and it can be marked as spent when in reality the rest of
     * the network believes it to be unspent if the signature or script
     * connecting to it was not actually valid.
     */
    isAvailableForSpending() {
        return this.availableForSpending;
    }
    /**
     * The backing script bytes which can be turned into a Script object.
     *
     * @return the scriptBytes
     */
    getScriptBytes() {
        return this.scriptBytes;
    }
    /**
     * Returns true if this output is to a key in the wallet or to an
     * address/script we are watching.
     */
    isMineOrWatched(transactionBag) {
        return this.isMine(transactionBag) || this.isWatched(transactionBag);
    }
    /**
     * Returns true if this output is to a key, or an address we have the keys
     * for, in the wallet.
     */
    isWatched(transactionBag) {
        try {
            const script = this.getScriptPubKey();
            return transactionBag.isWatchedScript(script);
        }
        catch (e) {
            // Just means we didn't understand the output of this transaction:
            // ignore it.
            console.debug("Could not parse tx output script: " + e);
            return false;
        }
    }
    /**
     * Returns true if this output is to a key, or an address we have the keys
     * for, in the wallet.
     */
    isMine(transactionBag) {
        try {
            const script = this.getScriptPubKey();
            if (script.isSentToRawPubKey()) {
                const pubkey = script.getPubKey();
                return transactionBag.isPubKeyMine(pubkey);
            }
            if (script.isPayToScriptHash()) {
                return transactionBag.isPayToScriptHashMine(script.getPubKeyHash());
            }
            else {
                const pubkeyHash = script.getPubKeyHash();
                return transactionBag.isPubKeyHashMine(pubkeyHash);
            }
        }
        catch (e) {
            // Just means we didn't understand the output of this transaction:
            // ignore it.
            console.debug("Could not parse tx " +
                (this.parent !== null ? this.parent.getHash() : "(no parent)") +
                " output script: " +
                e);
            return false;
        }
    }
    /**
     * Returns a human readable debug string.
     */
    toString() {
        try {
            const script = this.getScriptPubKey();
            let buf = "TxOut of ";
            buf += this.value.toString();
            if (script.isSentToAddress() || script.isPayToScriptHash())
                buf += " to " + script.getToAddress(this.params);
            else if (script.isSentToRawPubKey())
                buf += " to pubkey " + Utils.HEX.encode(script.getPubKey());
            else if (script.isSentToMultiSig())
                buf += " to multisig";
            else
                buf += " (unknown type)";
            buf += " script:" + script;
            return buf;
        }
        catch (e) {
            throw new Error("Script exception: " + e);
        }
    }
    /**
     * Returns the connected input.
     */
    getSpentBy() {
        return this.spentBy;
    }
    /**
     * Returns the transaction that owns this output.
     */
    getParentTransaction() {
        return this.parent;
    }
    /**
     * Returns the transaction hash that owns this output.
     */
    getParentTransactionHash() {
        return this.parent === null ? Sha256Hash.ZERO_HASH : this.parent.getHash();
    }
    /**
     * Returns a copy of the output detached from its containing transaction, if
     * need be.
     */
    duplicateDetached() {
        // TODO: Implement Arrays.clone
        return new TransactionOutput(this.params, null, this.value, this.scriptBytes);
    }
    equals(o) {
        if (this === o)
            return true;
        if (o === null || !(o instanceof TransactionOutput))
            return false;
        const other = o;
        return (this.value === other.value &&
            (this.parent === null ||
                (this.parent === other.parent &&
                    this.getIndex() === other.getIndex())) &&
            this.arraysEqual(this.scriptBytes, other.scriptBytes));
    }
    arraysEqual(a, b) {
        if (a.length !== b.length)
            return false;
        for (let i = 0; i < a.length; i++) {
            if (a[i] !== b[i])
                return false;
        }
        return true;
    }
    hashCode() {
        let result = this.value.hashCode();
        result = 31 * result + (this.parent ? this.parent.hashCode() : 0);
        for (let i = 0; i < this.scriptBytes.length; i++) {
            result = 31 * result + this.scriptBytes[i];
        }
        return result;
    }
    getDescription() {
        return this.description;
    }
    setDescription(description) {
        this.description = description;
    }
    /**
     * Creates a TransactionOutPoint for this output.
     * @param blockHash The block hash.
     * @return A TransactionOutPoint referencing this output.
     */
    getOutPointFor(blockHash) {
        const txId = this.getParentTransaction().getHash();
        const outputIndex = this.getParentTransaction().getOutputs().findIndex(output => output === this);
        return TransactionOutPoint.fromTransactionOutPoint4(this.params, outputIndex, blockHash, txId);
    }
}
__decorate([
    JsonProperty(),
    __metadata("design:type", Coin)
], TransactionOutput.prototype, "value", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], TransactionOutput.prototype, "scriptBytes", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Function)
], TransactionOutput.prototype, "scriptPubKey", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Boolean)
], TransactionOutput.prototype, "availableForSpending", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Function)
], TransactionOutput.prototype, "spentBy", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], TransactionOutput.prototype, "scriptLen", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], TransactionOutput.prototype, "tokenLen", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], TransactionOutput.prototype, "description", void 0);
