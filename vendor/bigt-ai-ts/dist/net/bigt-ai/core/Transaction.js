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
import { ChildMessage } from "./ChildMessage.js";
import { ProtocolException } from "../exception/ProtocolException.js";
import { Sha256Hash } from "./Sha256Hash.js";
import { TransactionInput } from "./TransactionInput.js";
import { TransactionOutput } from "./TransactionOutput.js";
import { TransactionOutPoint } from "./TransactionOutPoint.js";
import { CoinConstants } from "./CoinConstants.js";
import { PQKey } from "../crypto/pq/PQKey.js";
import { DeterministicKey } from "../crypto/DeterministicKey.js";
import { ECKey, KeyType } from "./ECKey.js";
import { Script } from "../script/Script.js";
import * as ScriptOpCodes from "../script/ScriptOpCodes.js";
import { VerificationException } from "../exception/VerificationException.js";
import { Purpose } from "./Purpose.js";
import { SigHash } from "./SigHash.js";
import { Utils } from "./Utils.js";
import { VarInt } from "./VarInt.js";
import { ScriptBuilder } from "../script/ScriptBuilder.js";
import { TransactionSignature } from "../crypto/TransactionSignature.js";
import { PQConstants } from "../crypto/pq/PQConstants.js";
import jackson_jsDefault from 'jackson-js';
const { JsonProperty } = jackson_jsDefault;
import { UnsafeByteArrayOutputStream } from "./UnsafeByteArrayOutputStream.js";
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
export class Transaction extends ChildMessage {
    constructor() {
        super(...arguments);
        // These are bitcoin serialized.
        this.version = 1;
        this.inputs = [];
        this.outputs = [];
        this.lockTime = 0;
        // This is an in memory helper only.
        this.hash = null;
        // Records a map of which blocks the transaction has appeared in
        this.appearsInHashes = null;
        // Tracks optimal encoding message size (mirror of Java field)
        this.optimalEncodingMessageSize = 0;
        this.purpose = Purpose.UNKNOWN;
        /**
         * This field can be used to record the memo of the payment request that
         * initiated the transaction. It's optional.
         */
        this.memo = null;
        this.data = null;
        this.dataSignature = null;
        this.dataClassName = null;
        this.toAddressInSubtangle = null;
        this.pqKeyBundle = null;
        this.pqSignatureBundle = null;
    }
    getPqKeyBundle() { return this.pqKeyBundle; }
    setPqKeyBundle(b) { this.pqKeyBundle = b; }
    getPqSignatureBundle() { return this.pqSignatureBundle; }
    setPqSignatureBundle(b) { this.pqSignatureBundle = b; }
    getToAddressInSubtangle() { return this.toAddressInSubtangle; }
    setToAddressInSubtangle(b) { this.toAddressInSubtangle = b; }
    getData() {
        return this.data;
    }
    setData(data) {
        this.data = data;
    }
    getDataSignature() {
        return this.dataSignature;
    }
    setDataSignature(signature) {
        this.dataSignature = signature;
    }
    getDataClassName() {
        return this.dataClassName;
    }
    setDataClassName(className) {
        this.dataClassName = className;
    }
    getMemo() {
        return this.memo;
    }
    setMemo(memo) {
        this.memo = memo;
    }
    getInputs() {
        return this.inputs;
    }
    getInput(index) {
        if (index < 0 || index >= this.inputs.length) {
            throw new Error("Input index out of bounds");
        }
        return this.inputs[index];
    }
    getOutputs() {
        return this.outputs;
    }
    verify() {
        // Check for duplicate outpoints
        const outpointSet = new Set();
        for (const input of this.inputs) {
            const outpointKey = input.getOutpoint().toString();
            if (outpointSet.has(outpointKey)) {
                throw new VerificationException("Duplicated outpoint");
            }
            outpointSet.add(outpointKey);
        }
        // Check for coinbase input in non-coinbase transaction
        if (!this.isCoinBase()) {
            for (const input of this.inputs) {
                if (input.isCoinBase()) {
                    throw new VerificationException("Unexpected coinbase input");
                }
            }
        }
        else {
            // For coinbase transactions, check script size
            if (this.inputs.length > 0) {
                const scriptBytes = this.inputs[0].getScriptBytes();
                if (scriptBytes.length < 2 || scriptBytes.length > 100) {
                    throw new VerificationException("Coinbase script size out of range");
                }
            }
        }
    }
    isTimeLocked() {
        return this.lockTime !== 0;
    }
    isOptInFullRBF() {
        // Implementation would go here
        return false;
    }
    getSigOpCount() {
        // Stub implementation
        return 0;
    }
    getParentBlock() {
        return this.parent;
    }
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the script that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignatureScript(inputIndex, redeemScript, type, anyoneCanPay) {
        const sigHash = TransactionSignature.calcSigHashValue(type, anyoneCanPay);
        return this.hashForSignature3(inputIndex, redeemScript.getProgram(), sigHash);
    }
    /**
     * Creates a transaction from the given serialized bytes, eg, from a block or a
     * tx network message.
     */
    static setTransaction2(params, payloadBytes) {
        const a = new Transaction(params);
        a.setValues3(params, payloadBytes, 0);
        return a;
    }
    /**
     * Creates a transaction by reading payload starting from offset bytes in.
     * Length of a transaction is fixed.
     */
    static setTransaction3(params, payload, offset) {
        const a = new Transaction(params);
        a.setValues3(params, payload, offset);
        return a;
    }
    /**
     * Creates a transaction by reading payload starting from offset bytes in.
     * Length of a transaction is fixed.
     *
     * @param params  NetworkParameters object.
     * @param payload Bitcoin protocol formatted byte array containing message
     *                content.
     * @param offset  The location of the first payload byte within the array.
     * @param length  The length of message if known. Usually this is provided when
     *                deserializing of the wire as the length will be provided as
     *                part of the header. If unknown then set to
     *                Message.UNKNOWN_LENGTH
     */
    static fromTransaction6(params, payload, offset, parent, serializer, length) {
        const a = new Transaction(params);
        a.setValues5(params, payload, offset, serializer, length);
        a.setParent(parent);
        return a;
    }
    /**
     * Creates a transaction by reading payload. Length of a transaction is fixed.
     */
    static fromTransaction5(params, payload, parent, serializer, length) {
        const a = new Transaction(params);
        a.setValues5(params, payload, 0, serializer, length);
        a.setParent(parent);
        return a;
    }
    static createCoinbaseTransaction(params, to, value, tokenInfo = null, // Use any for now to fix TokenInfo error
    memoInfo = null // Use any for now to fix MemoInfo error
    ) {
        const transaction = new Transaction(params);
        // Create PQKey from public key bytes, then use ScriptBuilder to create output script
        const pqKey = PQKey.fromPublicOnly(to);
        const script = ScriptBuilder.createOutputScript(pqKey);
        const output = new TransactionOutput(params, transaction, value, script.getProgram());
        // Create the coinbase input using the proper factory method
        const input = TransactionInput.fromCoinBase(params, transaction, output);
        // Override the script bytes to use the proper coinbase script (e.g., block height info)
        input.setScriptBytes(new Uint8Array([0, 0])); // Two zero bytes for coinbase
        transaction.addInput(input);
        transaction.addOutput(output);
        if (tokenInfo) {
            // Use the actual class name instead of calling .classname()
            transaction.setDataClassName("TokenInfo");
            transaction.setData(tokenInfo.toByteArray());
        }
        if (memoInfo) {
            // Create a simple memo string
            transaction.setMemo(memoInfo.toString());
        }
        return transaction;
    }
    /**
     * Returns the transaction hash as you see them in the block explorer.
     */
    getHash() {
        if (this.hash === null) {
            // Serialize the transaction excluding memo and dataSignature fields using positive count
            const buf = new Uint8Array(this.bitcoinSerializeWithoutMemoAndDataSignature());
            // console.debug("bitcoinSerializeWithoutMemoAndDataSignature transaction= " + Utils.HEX.encode(buf));
            this.hash = Sha256Hash.wrapReversed(Sha256Hash.hashTwice(buf));
            //console.debug("getHash was null "  );
        }
        //  console.debug("getHash " +this.hash.toString());
        return this.hash;
    }
    calcHash() {
        this.hash = null;
        return this.getHash();
    }
    calculateMemoLen() {
        let len = 4;
        if (this.memo !== null) {
            len += new TextEncoder().encode(this.memo).length;
        }
        return len;
    }
    calculateDataSignatureLen() {
        let len = 4;
        if (this.dataSignature !== null) {
            len += this.dataSignature.length;
        }
        return len;
    }
    /**
     * Used by BitcoinSerializer. The serializer has to calculate a hash for
     * checksumming so to avoid wasting the considerable effort a set method is
     * provided so the serializer can set it.
     * <p>
     * No verification is performed on this hash.
     */
    setHash(hash) {
        this.hash = hash;
    }
    getHashAsString() {
        return this.getHash().toString();
    }
    /**
     * Calculates the sum of the outputs that are sending coins to a key in the
     * wallet.
     */
    getValueSentToMe(transactionBag) {
        // This is tested in WalletTest.
        let v = CoinConstants.ZERO;
        for (const o of this.outputs) {
            if (!o.isMineOrWatched(transactionBag))
                continue;
            v = v.add(o.getValue());
        }
        return v;
    }
    /**
     * Returns a map of block [hashes] which contain the transaction mapped to
     * relativity counters, or null if this transaction doesn't have that data
     * because it's not stored in the wallet or because it has never appeared in a
     * block.
     */
    getAppearsInHashes() {
        return this.appearsInHashes !== null ? new Map(this.appearsInHashes) : null;
    }
    addBlockAppearance(blockHash, relativityOffset) {
        if (this.appearsInHashes === null) {
            // TODO: This could be a lot more memory efficient as we'll
            // typically only store one element.
            this.appearsInHashes = new Map();
        }
        this.appearsInHashes.set(blockHash, relativityOffset);
    }
    /**
     * Gets the sum of the outputs of the transaction. If the outputs are less than
     * the inputs, it does not count the fee.
     *
     * @return the sum of the outputs regardless of who owns them.
     */
    getOutputSum() {
        let totalOut = BigInt(0);
        for (const output of this.outputs) {
            totalOut += output.getValue().getValue();
        }
        return totalOut;
    }
    /**
     * Returns true if any of the outputs is marked as spent.
     */
    isAnyOutputSpent() {
        for (const output of this.outputs) {
            if (!output.isAvailableForSpending())
                return true;
        }
        return false;
    }
    /**
     * Returns false if this transaction has at least one output that is owned by
     * the given wallet and unspent, true otherwise.
     */
    isEveryOwnedOutputSpent(transactionBag) {
        for (const output of this.outputs) {
            if (output.isAvailableForSpending() &&
                output.isMineOrWatched(transactionBag))
                return false;
        }
        return true;
    }
    setUpdateTime(updatedAt) {
        // This is either the time the transaction was broadcast as measured from
        // the local clock, or the time from the
        // block in which it was included. Note that this can be changed by re-orgs
        // so the wallet may update this field.
        // Old serialized transactions don't have this field, thus null is valid. It
        // is used for returning an ordered
        // list of transactions from a wallet, which is helpful for presenting to
        // users.
        this.unCache();
    }
    unCache() {
        super.unCache();
        this.hash = null;
    }
    static calcLength(buf, offset) {
        let varint;
        // jump past version (uint32)
        let cursor = offset + 4;
        let i;
        varint = new VarInt(buf, cursor);
        const txInCount = Number(varint.value);
        cursor += varint.getOriginalSizeInBytes();
        for (i = 0; i < txInCount; i++) {
            // 36 = length of previous_outpoint
            cursor += 36;
            varint = new VarInt(buf, cursor);
            const scriptLen = Number(varint.value);
            // 4 = length of sequence field (unint32)
            cursor += scriptLen + 4 + varint.getOriginalSizeInBytes();
        }
        varint = new VarInt(buf, cursor);
        const txOutCount = Number(varint.value);
        cursor += varint.getOriginalSizeInBytes();
        for (i = 0; i < txOutCount; i++) {
            // 8 = length of tx value field (uint64)
            cursor += 8;
            varint = new VarInt(buf, cursor);
            const scriptLen = Number(varint.value);
            cursor += scriptLen + varint.getOriginalSizeInBytes();
        }
        // 4 = length of lock_time field (uint32)
        return cursor - offset + 4;
    }
    parse() {
        this.cursor = this.offset;
        this.version = this.readUint32();
        this.optimalEncodingMessageSize = 4;
        // First come the inputs.
        const numInputs = this.readVarInt();
        this.optimalEncodingMessageSize += VarInt.sizeOf(numInputs);
        this.inputs = [];
        for (let i = 0; i < numInputs; i++) {
            const input = TransactionInput.fromTransactionInput5(this.params, this, this.payload, this.cursor, this.serializer);
            this.inputs.push(input);
            const scriptLen = this.readVarInt1(TransactionOutPoint.MESSAGE_LENGTH);
            const connectedOutput = input.getOutpoint().connectedOutput;
            const addLen = 4 + (connectedOutput == null ? 0 : connectedOutput.getMessageSize());
            this.optimalEncodingMessageSize +=
                TransactionOutPoint.MESSAGE_LENGTH +
                    addLen +
                    VarInt.sizeOf(scriptLen) +
                    scriptLen +
                    4;
            this.cursor += scriptLen + 4 + addLen;
        }
        // Now the outputs
        const numOutputs = this.readVarInt();
        this.optimalEncodingMessageSize += VarInt.sizeOf(numOutputs);
        this.outputs = [];
        for (let i = 0; i < numOutputs; i++) {
            const output = TransactionOutput.fromTransactionOutput(this.params, this, this.payload, this.cursor, this.serializer);
            this.outputs.push(output);
            this.cursor += output.getMessageSize();
            this.optimalEncodingMessageSize += output.getMessageSize();
        }
        this.lockTime = this.readUint32();
        this.optimalEncodingMessageSize += 4;
        let len = this.readUint32();
        this.optimalEncodingMessageSize += VarInt.sizeOf(len);
        if (len > 0) {
            const buf = this.readBytes(len);
            this.dataClassName = new TextDecoder().decode(buf);
            this.optimalEncodingMessageSize += len;
        }
        len = this.readUint32();
        this.optimalEncodingMessageSize += VarInt.sizeOf(len);
        if (len > 0) {
            this.data = this.readBytes(len);
            this.optimalEncodingMessageSize += len;
        }
        len = this.readUint32();
        this.optimalEncodingMessageSize += VarInt.sizeOf(len);
        if (len > 0) {
            this.toAddressInSubtangle = this.readBytes(len);
            this.optimalEncodingMessageSize += len;
        }
        len = this.readUint32();
        this.optimalEncodingMessageSize += VarInt.sizeOf(len);
        if (len > 0) {
            this.memo = new TextDecoder().decode(this.readBytes(len));
            this.optimalEncodingMessageSize += len;
        }
        len = this.readUint32();
        this.optimalEncodingMessageSize += VarInt.sizeOf(len);
        if (len > 0) {
            this.dataSignature = this.readBytes(len);
            this.optimalEncodingMessageSize += len;
        }
        // PQ witness data (conditional on version).
        if (this.version >= PQConstants.TX_PQ_VERSION) {
            len = this.readUint32();
            this.optimalEncodingMessageSize += 4;
            if (len > 0) {
                this.pqKeyBundle = this.readBytes(len);
                this.optimalEncodingMessageSize += len;
            }
            len = this.readUint32();
            this.optimalEncodingMessageSize += 4;
            if (len > 0) {
                this.pqSignatureBundle = this.readBytes(len);
                this.optimalEncodingMessageSize += len;
            }
        }
        this.length = this.cursor - this.offset;
        this.calcHash;
    }
    getOptimalEncodingMessageSize() {
        if (this.optimalEncodingMessageSize !== 0)
            return this.optimalEncodingMessageSize;
        this.optimalEncodingMessageSize = this.getMessageSize();
        return this.optimalEncodingMessageSize;
    }
    /**
     * The priority (coin age) calculation doesn't use the regular message size, but
     * rather one adjusted downwards for the number of inputs. The goal is to
     * incentivise cleaning up the UTXO set with free transactions, if one can do
     * so.
     */
    getMessageSizeForPriorityCalc() {
        let size = this.getMessageSize();
        for (const input of this.inputs) {
            // 41: min size of an input
            // 110: enough to cover a compressed pubkey p2sh redemption
            // (somewhat arbitrary).
            const benefit = 41 + Math.min(110, input.getScriptSig().getProgram().length);
            if (size > benefit)
                size -= benefit;
        }
        return size;
    }
    /**
     * A coinbase transaction is one that creates a new coin.
     */
    isCoinBase() {
        return this.inputs.length === 1 && this.inputs[0].isCoinBase();
    }
    /**
     * A human readable version of the transaction useful for debugging. The format
     * is not guaranteed to be stable.
     *
     */
    toString() {
        let s = [];
        s.push("  " + (this.hash ? this.hash.toString() : this.calcHash().toString()) + "\n");
        // if (this.updatedAt != null)
        //     s.push(" updated: " + Utils.dateTimeFormat(this.updatedAt) + '\n');
        if (this.version !== 1)
            s.push("  version " + this.version + "\n");
        if (this.isTimeLocked()) {
            s.push("  time locked until ");
            if (this.lockTime < Transaction.LOCKTIME_THRESHOLD) {
                s.push("block " + this.lockTime);
            }
            else {
                s.push(Utils.dateTimeFormat(this.lockTime * 1000));
            }
            s.push("\n");
        }
        if (this.isOptInFullRBF()) {
            s.push("  opts into full replace-by-fee\n");
        }
        if (this.isCoinBase()) {
            let script;
            let script2;
            try {
                script =
                    this.inputs.length === 0
                        ? "None"
                        : this.inputs[0].getScriptSig().toString();
                script2 =
                    this.outputs.length === 0 ? "None" : this.outputs[0].toString();
            }
            catch (e) {
                script = "???";
                script2 = "???";
            }
            s.push("     == COINBASE (scriptSig " +
                script +
                ")  (scriptPubKey " +
                script2 +
                ")\n");
            return s.join("");
        }
        if (this.inputs.length > 0) {
            for (const input of this.inputs) {
                s.push("     ");
                s.push("in   ");
                try {
                    let scriptSigStr = "";
                    const ss = input.getScriptSig();
                    if (ss)
                        scriptSigStr = ss.toString();
                    s.push(scriptSigStr && scriptSigStr.length > 0
                        ? scriptSigStr
                        : "<no scriptSig>");
                    const inputValue = input.getValue ? input.getValue() : null;
                    if (inputValue != null)
                        s.push(" " + inputValue.toString());
                    s.push("\n          ");
                    s.push("outpoint:");
                    const outpoint = input.getOutpoint ? input.getOutpoint() : null;
                    s.push(outpoint ? outpoint.toString() : "null");
                    const connectedOutput = outpoint && outpoint.getConnectedOutput
                        ? outpoint.getConnectedOutput()
                        : null;
                    if (connectedOutput != null) {
                        const scriptPubKey = connectedOutput.getScriptPubKey
                            ? connectedOutput.getScriptPubKey()
                            : null;
                        if (scriptPubKey &&
                            (scriptPubKey.isSentToAddress() ||
                                scriptPubKey.isPayToScriptHash())) {
                            s.push(" hash160:");
                            s.push(Utils.HEX.encode(scriptPubKey.getPubKeyHash()));
                        }
                    }
                    if (input.hasSequence && input.hasSequence()) {
                        s.push("\n          sequence:" +
                            (input.getSequenceNumber
                                ? input.getSequenceNumber().toString(16)
                                : "unknown"));
                        if (input.isOptInFullRBF && input.isOptInFullRBF())
                            s.push(", opts into full RBF");
                    }
                }
                catch (e) {
                    s.push("[exception: " + (e && e.message ? e.message : e) + "]");
                }
                s.push("\n");
            }
        }
        else {
            s.push("     ");
            // s.push("INCOMPLETE: No inputs!\n");
        }
        for (const out of this.outputs) {
            s.push("     ");
            s.push("out  ");
            try {
                let scriptPubKeyStr = out.getScriptPubKey
                    ? out.getScriptPubKey().toString()
                    : "";
                s.push(scriptPubKeyStr && scriptPubKeyStr.length > 0
                    ? scriptPubKeyStr
                    : "<no scriptPubKey>");
                s.push("\n ");
                s.push(out.getValue().toString());
                if (!out.isAvailableForSpending()) {
                    s.push(" Spent");
                }
                const spentBy = out.getSpentBy ? out.getSpentBy() : null;
                if (spentBy != null) {
                    const pt = spentBy.getParentTransaction
                        ? spentBy.getParentTransaction()
                        : null;
                    if (pt && pt.getHash) {
                        const h = pt.getHash();
                        s.push(" by ");
                        s.push(h ? h.toString() : "unknown");
                    }
                    else {
                        s.push(" by unknown");
                    }
                }
            }
            catch (e) {
                s.push("[exception: " + (e && e.message ? e.message : e) + "]");
            }
            s.push("\n");
        }
        if (this.memo != null)
            s.push("   memo " + this.memo + "\n");
        return s.join("");
    }
    /**
     * Removes all the inputs from this transaction. Note that this also invalidates
     * the length attribute
     */
    clearInputs() {
        this.unCache();
        for (const input of this.inputs) {
            input.setParent(null);
        }
        this.inputs = [];
        // You wanted to reserialize, right?
        this.length = this.unsafeBitcoinSerialize().length;
    }
    /**
     * Adds an input to this transaction that imports value from the given output.
     * Note that this input is <i>not</i> complete and after every input is added
     * with and every output is added with , a {@link TransactionSigner} must be
     * used to finalize the transaction and finish the inputs off. Otherwise it
     * won't be accepted by the network.
     *
     * @return the newly created input.
     */
    addInput2(blockHash, from) {
        if (this.params == null || blockHash == null) {
            throw new ProtocolException("Network parameters not set");
        }
        return this.addInput1(TransactionInput.fromTransactionInput4(this.params, this, from, blockHash));
    }
    // Alias for backward compatibility
    addInput(input) {
        return this.addInput1(input);
    }
    addInput1(input) {
        this.unCache();
        input.setParent(this);
        this.inputs.push(input);
        this.adjustLength2(this.inputs.length, 0);
        return input;
    }
    adjustLength2(newArraySize, adjustment) {
        // The super class might not have this method, so we'll skip calling it
        if (this.parent !== null && this.parent.adjustLength2) {
            this.parent.adjustLength2(newArraySize, adjustment);
        }
    }
    /**
     * Adds a new and fully signed input for the given parameters. Note that this
     * method is <b>not</b> thread safe and requires external synchronization.
     * Please refer to general documentation on Bitcoin scripting and contracts to
     * understand the values of sigHash and anyoneCanPay: otherwise you can use the
     * other form of this method that sets them to typical defaults.
     *
     * @throws ScriptException if the scriptPubKey is not a pay to address or pay to
     *                         pubkey script.
     */
    async addSignedInput(prevOut, scriptPubKey, sigKey, sigHash = SigHash.ALL, anyoneCanPay = false) {
        // Verify the API user didn't try to do operations out of order.
        if (this.outputs.length === 0) {
            throw new Error("Attempting to sign tx without outputs.");
        }
        const input = TransactionInput.fromOutpoint4(this.params, this, new Uint8Array(), prevOut);
        this.addInput(input);
        const hash = this.hashForSignature2(this.inputs.length - 1, scriptPubKey, sigHash, anyoneCanPay);
        const txSig = await this.signEc(sigKey, hash, sigHash, anyoneCanPay);
        if (scriptPubKey.isSentToAddress()) {
            input.setScriptSig(ScriptBuilder.createInputScript(txSig, sigKey));
        }
        else if (scriptPubKey.isSentToMultiSig()) {
            input.setScriptSig(ScriptBuilder.createInputScript(txSig));
        }
        else {
            throw new Error(`Don't know how to sign for this kind of scriptPubKey: ${scriptPubKey}`);
        }
        return input;
    }
    async signInputs(prevOut, scriptPubKey, sigKey) {
        const hash = this.hashForSignature2(this.inputs.length - 1, scriptPubKey, SigHash.ALL, false);
        const txSig = await this.signEc(sigKey, hash, SigHash.ALL, false);
        for (const input of this.inputs) {
            // TODO only sign if valid signature can be created
            if (input.getScriptBytes().length !== 0) {
                continue;
            }
            if (scriptPubKey.isSentToAddress()) {
                input.setScriptSig(ScriptBuilder.createInputScript(txSig, sigKey));
            }
            else if (scriptPubKey.isSentToMultiSig()) {
                input.setScriptSig(ScriptBuilder.createInputScript(txSig));
            }
            else {
                throw new Error(`Don't know how to sign for this kind of scriptPubKey: ${scriptPubKey}`);
            }
        }
    }
    /**
     * Same as
     * {@link #addSignedInput(TransactionOutPoint, net.bigt-ai.script.Script, ECKey, net.bigt-ai.core.Transaction.SigHash, boolean)}
     * but defaults to {@link SigHash#ALL} and "false" for the anyoneCanPay flag.
     * This is normally what you want.
     */
    async addSignedInputDefault(prevOut, scriptPubKey, sigKey) {
        return this.addSignedInput(prevOut, scriptPubKey, sigKey, SigHash.ALL, false);
    }
    async signEc(sigKey, hash, sigHash, anyoneCanPay) {
        let txSig;
        if (sigKey instanceof DeterministicKey) {
            txSig = await sigKey.ecSign(hash, null);
        }
        else if (sigKey instanceof ECKey) {
            txSig = sigKey.sign(hash);
        }
        else {
            throw new Error(`EC signing requires an EC key, got ${sigKey.constructor.name}`);
        }
        return new TransactionSignature(txSig.r, txSig.s, TransactionSignature.calcSigHashValue(sigHash, anyoneCanPay));
    }
    /**
     * Removes all the outputs from this transaction. Note that this also
     * invalidates the length attribute
     */
    clearOutputs() {
        this.unCache();
        for (const output of this.outputs) {
            output.setParent(null);
        }
        this.outputs = [];
        // You wanted to reserialize, right?
        this.length = this.unsafeBitcoinSerialize().length;
    }
    /**
     * Creates an output based on the given address and value, adds it to this
     * transaction, and returns the new output.
     */
    addOutputAddress(value, address) {
        if (this.params == null) {
            throw new ProtocolException("Network parameters not set");
        }
        return this.addOutput(TransactionOutput.fromAddress(this.params, this, value, address));
    }
    /**
     * Creates an output that pays to the given pubkey directly (no address) with
     * the given value, adds it to this transaction, and returns the new output.
     */
    addOutputEckey(value, pubkey) {
        if (this.params == null) {
            throw new ProtocolException("Network parameters not set");
        }
        return this.addOutput(TransactionOutput.fromCoinKey(this.params, this, value, pubkey));
    }
    addOutput(toOrValue, key) {
        if (key !== undefined) {
            const value = toOrValue;
            if (key.getKeyType() === KeyType.PQ) {
                return this.addOutputEckey(value, key);
            }
            return this.addOutputAddress(value, key.toAddress(this.params));
        }
        const to = toOrValue;
        this.unCache();
        to.setParent(this);
        this.outputs.push(to);
        this.adjustLength(this.outputs.length, to.getLength());
        return to;
    }
    /**
     * Creates an output that pays to the given script. The address and key forms
     * are specialisations of this method, you won't normally need to use it unless
     * you're doing unusual things.
     */
    addOutputScript(value, script) {
        if (this.params == null) {
            throw new ProtocolException("Network parameters not set");
        }
        return this.addOutput(new TransactionOutput(this.params, this, value, script.getProgram()));
    }
    /**
     * Calculates a signature that is valid for being inserted into the input at the
     *    given position. This is simply a wrapper around calling
     * {@link Transaction#hashForSignature(int, byte[], net.bigt-ai.core.Transaction.SigHash, boolean)}
     * followed by {@link PQKey#sign(Sha256Hash)} and then returning a
     * SignatureBundle.
     *
     * @param inputIndex   Which input to calculate the signature for, as an index.
     * @param key          The private key used to calculate the signature.
     * @param redeemScript Byte-exact contents of the scriptPubKey that is being
     *                     satisified, or the P2SH redeem script.
     * @param hashType     Signing mode, see the enum for documentation.
     * @param anyoneCanPay Signing mode, see the SigHash enum for documentation.
     * @return A SignatureBundle.
     */
    async calculateSignature(inputIndex, key, redeemScript, hashType, anyoneCanPay) {
        const hash = this.hashForSignature(inputIndex, redeemScript, hashType, anyoneCanPay);
        if (key.getKeyType() === KeyType.EC) {
            return this.ecSign(key, hash, hashType, anyoneCanPay);
        }
        const sigBundle = await key.signWithAesKey(hash, null);
        // Store PQ signature for later serialization (matching Java Wallet behavior)
        if (this.version >= PQConstants.TX_PQ_VERSION) {
            this.pqSignatureBundle = sigBundle.serialize();
        }
        return new TransactionSignature(1n, 1n, TransactionSignature.calcSigHashValue(hashType, anyoneCanPay));
    }
    async calculateSignature2(inputIndex, key, redeemScript, hashType, anyoneCanPay) {
        const hash = this.hashForSignature2(inputIndex, redeemScript, hashType, anyoneCanPay);
        if (key.getKeyType() === KeyType.EC) {
            return this.ecSign(key, hash, hashType, anyoneCanPay);
        }
        const sigBundle = await key.signWithAesKey(hash, null);
        if (this.version >= PQConstants.TX_PQ_VERSION) {
            this.pqSignatureBundle = sigBundle.serialize();
        }
        return new TransactionSignature(1n, 1n, TransactionSignature.calcSigHashValue(hashType, anyoneCanPay));
    }
    async ecSign(key, hash, hashType, anyoneCanPay) {
        let ts;
        if (key instanceof DeterministicKey) {
            ts = await key.ecSign(hash, null);
        }
        else {
            ts = key.sign(hash);
        }
        return new TransactionSignature(ts.r, ts.s, TransactionSignature.calcSigHashValue(hashType, anyoneCanPay));
    }
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the bytes that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignature(inputIndex, redeemScript, type, anyoneCanPay) {
        const sigHashType = TransactionSignature.calcSigHashValue(type, anyoneCanPay);
        return this.hashForSignature3(inputIndex, redeemScript, sigHashType);
    }
    /**
     * <p>
     * Calculates a signature hash, that is, a hash of a simplified form of the
     * transaction. How exactly the transaction is simplified is specified by the
     * type and anyoneCanPay parameters.
     * </p>
     *
     * <p>
     * This is a low level API and when using the regular {@link Wallet} class you
     * don't have to call this yourself. When working with more complex transaction
     * types and contracts, it can be necessary. When signing a P2SH output the
     * redeemScript should be the script encoded into the scriptSig field, for
     * normal transactions, it's the scriptPubKey of the output you're signing for.
     * </p>
     *
     * @param inputIndex   input the signature is being calculated for. Tx
     *                     signatures are always relative to an input.
     * @param redeemScript the script that should be in the given input during
     *                     signing.
     * @param type         Should be SigHash.ALL
     * @param anyoneCanPay should be false.
     */
    hashForSignature2(inputIndex, redeemScript, type, anyoneCanPay) {
        const sigHash = TransactionSignature.calcSigHashValue(type, anyoneCanPay);
        return this.hashForSignature3(inputIndex, redeemScript.getProgram(), sigHash);
    }
    // TODO check this, do signatures sign everything in the transaction?
    /**
     * This is required for signatures which use a sigHashType which cannot be
     * represented using SigHash and anyoneCanPay See transaction
     * c99c49da4c38af669dea436d3e73780dfdb6c1ecf9958baa52960e8baee30e73, which has
     * sigHashType 0
     */
    hashForSignature3(inputIndex, connectedScript, sigHashType) {
        if (!this.params) {
            throw new Error("Network parameters not set");
        }
        // This step has no purpose beyond being synchronized with Bitcoin Core's bugs.
        // OP_CODESEPARATOR is a legacy holdover from a previous, broken design of executing
        // scripts that shipped in Bitcoin 0.1. It was seriously flawed and would have let anyone
        // take anyone elses money. Later versions switched to the design we use today where 
        // scripts are executed independently but share a stack. This left the OP_CODESEPARATOR 
        // instruction having no purpose as it was only meant to be used internally, not actually
        // ever put into scripts. Deleting OP_CODESEPARATOR is a step that should never be 
        // required but if we don't do it, we could split off the main chain.
        connectedScript = Script.removeAllInstancesOfOp(connectedScript, ScriptOpCodes.OP_CODESEPARATOR);
        // Create a copy of this transaction to operate upon because we need
        // make changes to the inputs and outputs.
        // It would not be thread-safe to change the attributes of the
        // transaction object itself.
        const tx = this.params.getDefaultSerializer().makeTransaction(new Uint8Array(this.bitcoinSerialize()));
        // Clear input scripts in preparation for signing. If we're signing
        // a fresh transaction that step isn't very helpful, but it doesn't add much
        // cost relative to the actual EC math so we'll do it anyway.
        for (let i = 0; i < tx.inputs.length; i++) {
            tx.inputs[i].clearScriptBytes();
        }
        // Clear PQ witness data to break circular dependency:
        // the PQ signature bundle cannot sign itself.
        if (tx.version >= PQConstants.TX_PQ_VERSION) {
            tx.setPqKeyBundle(null);
            tx.setPqSignatureBundle(null);
        }
        // Set the input to the script of its output. Bitcoin Core does this
        // but the step has no obvious purpose as the signature covers the hash 
        // of the prevout transaction which obviously includes the output script
        // already. Perhaps it felt safer to him in some way, or is another
        // leftover from how the code was written.
        const input = tx.inputs[inputIndex];
        input.setScriptBytes(connectedScript);
        if ((sigHashType & 0x1f) === 2) { // SIGHASH_NONE
            // SIGHASH_NONE means no outputs are signed at all - the
            // signature is effectively for a "blank cheque".
            tx.outputs = [];
            // The signature isn't broken by new versions of the transaction
            // issued by other parties.
            for (let i = 0; i < tx.inputs.length; i++)
                if (i !== inputIndex)
                    tx.inputs[i].setSequenceNumber(0);
        }
        else if ((sigHashType & 0x1f) === 3) { // SIGHASH_SINGLE
            // SIGHASH_SINGLE means only sign the output at the same index
            // as the input (ie, my output).
            if (inputIndex >= tx.outputs.length) {
                // The input index is beyond the number of outputs, it's a
                // buggy signature made by a broken
                // Bitcoin implementation. Bitcoin Core also contains a bug
                // in handling this case:
                // any transaction output that is signed in this case will
                // result in both the signed output
                // and any future outputs to this public key being
                // steal-able by anyone who has
                // the resulting signature and the public key (both of which
                // are part of the signed tx input).
                // Bitcoin Core's bug is that SignatureHash was supposed to
                // return a hash and on this codepath it
                // actually returns the constant "1" to indicate an error,
                // which is never checked for. Oops.
                return Sha256Hash.wrapString("0100000000000000000000000000000000000000000000000000000000000000");
            }
            // In SIGHASH_SINGLE the outputs after the matching input index
            // are deleted, and the outputs before
            // that position are "nulled out". Unintuitively, the value in a
            // "null" transaction is set to -1.
            tx.outputs = tx.outputs.slice(0, inputIndex + 1);
            for (let i = 0; i < inputIndex; i++)
                tx.outputs[i] = new TransactionOutput(tx.params, tx, CoinConstants.NEGATIVE_SATOSHI, new Uint8Array());
            // The signature isn't broken by new versions of the transaction
            // issued by other parties.
            for (let i = 0; i < tx.inputs.length; i++)
                if (i !== inputIndex)
                    tx.inputs[i].setSequenceNumber(0);
        }
        if ((sigHashType & 0x80) !== 0) { // SIGHASH_ANYONECANPAY
            // SIGHASH_ANYONECANPAY means the signature in the input is not
            // broken by changes/additions/removals
            // of other inputs. For example, this is useful for building
            // assurance contracts.
            tx.inputs = [input];
        }
        // Serialize and hash the transaction — use the normal serialization
        // (excluding PQ witness which was already nulled above), matching Java's
        // hashForSignature which calls tx.bitcoinSerialize(bos).
        const stream = new UnsafeByteArrayOutputStream(tx.length === tx.constructor.UNKNOWN_LENGTH ? 256 : tx.length + 4);
        tx.bitcoinSerialize(stream);
        // We also have to write a hash type (sigHashType is actually an unsigned char)
        Utils.uint32ToByteStreamLE(sigHashType & 0x000000ff, stream);
        const hash = Sha256Hash.twiceOf(stream.toByteArray());
        return hash;
    }
    bitcoinSerializeForSignature(stream) {
        Utils.uint32ToByteStreamLE(this.version, stream);
        stream.write(new VarInt(this.inputs.length).encode());
        for (const input of this.inputs) {
            input.bitcoinSerialize(stream);
        }
        stream.write(new VarInt(this.outputs.length).encode());
        for (const output of this.outputs) {
            output.bitcoinSerialize(stream);
        }
        Utils.uint32ToByteStreamLE(this.lockTime, stream);
    }
    bitcoinSerializeForSignatureHash(stream) {
        Utils.uint32ToByteStreamLE(this.version, stream);
        stream.write(new VarInt(this.inputs.length).encode());
        for (const input of this.inputs) {
            input.bitcoinSerialize(stream);
        }
        stream.write(new VarInt(this.outputs.length).encode());
        for (const output of this.outputs) {
            output.bitcoinSerialize(stream);
        }
        Utils.uint32ToByteStreamLE(this.lockTime, stream);
        // Include additional fields that are part of the signature hash calculation
        // write dataClassName
        if (this.dataClassName == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.dataClassName.length, stream);
            stream.write(new TextEncoder().encode(this.dataClassName));
        }
        // write data
        if (this.data == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.data.length, stream);
            if (this.data.length > 0) {
                stream.write(this.data);
            }
        }
        // write toAddressInSubtangle
        if (this.toAddressInSubtangle == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.toAddressInSubtangle.length, stream);
            if (this.toAddressInSubtangle.length > 0) {
                stream.write(this.toAddressInSubtangle);
            }
        }
        // write memo
        if (this.memo == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            const membyte = new TextEncoder().encode(this.memo);
            Utils.uint32ToByteStreamLE(membyte.length, stream);
            stream.write(membyte);
        }
        // write dataSignature
        if (this.dataSignature == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.dataSignature.length, stream);
            if (this.dataSignature.length > 0) {
                stream.write(this.dataSignature);
            }
        }
    }
    unsafeBitcoinSerialize() {
        const stream = new UnsafeByteArrayOutputStream(this.length < 32 ? 32 : this.length + 32);
        this.bitcoinSerializeToStream(stream);
        return stream.toByteArray();
    }
    unsafeBitcoinSerializeForSignature() {
        const stream = new UnsafeByteArrayOutputStream(this.length < 32 ? 32 : this.length + 32);
        this.bitcoinSerializeForSignature(stream);
        return stream.toByteArray();
    }
    bitcoinSerializeToStream(stream) {
        this.bitcoinSerializeForSignature(stream);
        // write dataClassName
        if (this.dataClassName == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            const classNameBytes = new TextEncoder().encode(this.dataClassName);
            Utils.uint32ToByteStreamLE(classNameBytes.length, stream);
            stream.write(classNameBytes);
        }
        // write data
        if (this.data == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.data.length, stream);
            if (this.data.length > 0) {
                stream.write(this.data);
            }
        }
        // write toAddressInSubtangle
        if (this.toAddressInSubtangle == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.toAddressInSubtangle.length, stream);
            if (this.toAddressInSubtangle.length > 0) {
                stream.write(this.toAddressInSubtangle);
            }
        }
        // write memo
        if (this.memo == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            const membyte = new TextEncoder().encode(this.memo);
            Utils.uint32ToByteStreamLE(membyte.length, stream);
            stream.write(membyte);
        }
        // write dataSignature
        if (this.dataSignature == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.dataSignature.length, stream);
            stream.write(this.dataSignature);
        }
        // PQ witness data at the end (wire format only, not part of sighash).
        if (this.version >= PQConstants.TX_PQ_VERSION) {
            if (this.pqKeyBundle == null) {
                Utils.uint32ToByteStreamLE(0, stream);
            }
            else {
                Utils.uint32ToByteStreamLE(this.pqKeyBundle.length, stream);
                stream.write(this.pqKeyBundle);
            }
            if (this.pqSignatureBundle == null) {
                Utils.uint32ToByteStreamLE(0, stream);
            }
            else {
                Utils.uint32ToByteStreamLE(this.pqSignatureBundle.length, stream);
                stream.write(this.pqSignatureBundle);
            }
        }
    }
    /**
     * Transactions can have an associated lock time, specified either as a block
     * height or in seconds since the UNIX epoch. A transaction is not allowed to be
     * confirmed by miners until the lock time is reached, and since Bitcoin 0.8+ a
     * transaction that did not end its lock period (non final) is considered to be
     * non standard and won't be relayed or included in the memory pool either.
     */
    getLockTime() {
        return this.lockTime;
    }
    /**
     * Transactions can have an associated lock time, specified either as a block
     * height or in seconds since the UNIX epoch. A transaction is not allowed to be
     * confirmed by miners until the lock time is reached, and since Bitcoin 0.8+ a
     * transaction that did not end its lock period (non final) is considered to be
     * non standard and won't be relayed or included in the memory pool either.
     */
    setLockTime(lockTime) {
        this.unCache();
        let seqNumSet = false;
        for (const input of this.inputs) {
            if (input.getSequenceNumber() != TransactionInput.NO_SEQUENCE) {
                seqNumSet = true;
                break;
            }
        }
        if (lockTime != 0 && (!seqNumSet || this.inputs.length == 0)) {
            // At least one input must have a non-default sequence number for
            // lock times to have any effect.
            // For instance one of them can be set to zero to make this feature
            // work.
            console.warn("You are setting the lock time on a transaction but none of the inputs have non-default sequence numbers. This will not do what you expect!");
        }
        this.lockTime = lockTime;
    }
    /**
     * Serialize the transaction excluding memo and dataSignature fields
     * This is used for calculating the transaction hash using positive counting approach.
     */
    bitcoinSerializeWithoutMemoAndDataSignature() {
        const stream = new UnsafeByteArrayOutputStream(this.length < 32 ? 32 : this.length);
        // Serialize all fields except memo and dataSignature (positive counting approach)
        Utils.uint32ToByteStreamLE(this.version, stream);
        stream.write(new VarInt(this.inputs.length).encode());
        for (const input of this.inputs) {
            input.bitcoinSerialize(stream);
        }
        stream.write(new VarInt(this.outputs.length).encode());
        for (const output of this.outputs) {
            output.bitcoinSerialize(stream);
        }
        Utils.uint32ToByteStreamLE(this.lockTime, stream);
        // write dataClassName
        if (this.dataClassName == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.dataClassName.length, stream);
            stream.write(new TextEncoder().encode(this.dataClassName));
        }
        // write data
        if (this.data == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.data.length, stream);
            if (this.data.length > 0) {
                stream.write(this.data);
            }
        }
        // write toAddressInSubtangle
        if (this.toAddressInSubtangle == null) {
            Utils.uint32ToByteStreamLE(0, stream);
        }
        else {
            Utils.uint32ToByteStreamLE(this.toAddressInSubtangle.length, stream);
            if (this.toAddressInSubtangle.length > 0) {
                stream.write(this.toAddressInSubtangle);
            }
        }
        // Note: memo, dataSignature AND the PQ witness bundles (pqKeyBundle /
        // pqSignatureBundle) are all excluded entirely — not even their lengths are
        // written. Java's Transaction.bitcoinSerializeWithoutMemoAndDataSignature()
        // stops at toAddressInSubtangle; the PQ bundles are only written by the
        // full serialization (bitcoinSerializeToStream). Appending them here made
        // every TS-computed txid differ from the node's, so polling
        // getTransactionStatus(tx.getHash()) always returned UNKNOWN even though
        // the transaction had confirmed on-chain.
        //
        // This matches the Java implementation's positive counting approach.
        return stream.toByteArray();
    }
}
/**
 * Threshold for lockTime: below this value it is interpreted as block number,
 * otherwise as timestamp.
 **/
Transaction.LOCKTIME_THRESHOLD = 500000000; // Tue Nov 5
// 00:53:20 1985 UTC
/** Same but as a BigInteger for CHECKLOCKTIMEVERIFY */
Transaction.LOCKTIME_THRESHOLD_BIG = BigInt(Transaction.LOCKTIME_THRESHOLD);
/**
 * @deprecated Instead use SigHash.ANYONECANPAY.value or
 *             SigHash.ANYONECANPAY.byteValue() as appropriate.
 */
Transaction.SIGHASH_ANYONECANPAY_VALUE = 0x80;
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Transaction.prototype, "version", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], Transaction.prototype, "inputs", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Array)
], Transaction.prototype, "outputs", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Transaction.prototype, "lockTime", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Sha256Hash)
], Transaction.prototype, "hash", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Map)
], Transaction.prototype, "appearsInHashes", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Transaction.prototype, "optimalEncodingMessageSize", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Number)
], Transaction.prototype, "purpose", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Transaction.prototype, "memo", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Transaction.prototype, "data", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Transaction.prototype, "dataSignature", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", String)
], Transaction.prototype, "dataClassName", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Transaction.prototype, "toAddressInSubtangle", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Transaction.prototype, "pqKeyBundle", void 0);
__decorate([
    JsonProperty(),
    __metadata("design:type", Uint8Array)
], Transaction.prototype, "pqSignatureBundle", void 0);
