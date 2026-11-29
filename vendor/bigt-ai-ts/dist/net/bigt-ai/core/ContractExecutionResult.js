import { Sha256Hash } from './Sha256Hash.js';
import { Spent } from './Spent.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class ContractExecutionResult extends Spent {
    constructor(contractid, outputTxHash, outputTx, prevblockhash, cancelRecords, remainderRecords, inserttime, remainderContractEventRecord, referencedOrderBlocks, chainlength) {
        super();
        this.contracttokenid = null;
        this.prevblockhash = null;
        this.chainlength = 0;
        this.referencedBlocks = new Set();
        this.outputTxHash = null;
        this.cancelRecords = new Set();
        this.remainderRecords = new Set();
        // Not part of toByteArray, not persistent
        this.outputTx = null;
        this.remainderContractEventRecord = null;
        if (contractid)
            this.contracttokenid = contractid;
        if (outputTxHash)
            this.outputTxHash = outputTxHash;
        if (outputTx)
            this.outputTx = outputTx;
        if (prevblockhash)
            this.prevblockhash = prevblockhash;
        if (cancelRecords)
            this.cancelRecords = cancelRecords;
        if (remainderRecords)
            this.remainderRecords = remainderRecords;
        if (inserttime)
            this.setTime(inserttime);
        if (remainderContractEventRecord)
            this.remainderContractEventRecord = remainderContractEventRecord;
        if (referencedOrderBlocks)
            this.referencedBlocks = referencedOrderBlocks;
        if (chainlength)
            this.chainlength = chainlength;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const superBytes = new Uint8Array(super.toByteArray());
            baos.writeBytes(superBytes, 0, superBytes.length);
            baos.writeNBytesString(this.contracttokenid || "");
            const outputTxHashBytes = this.outputTxHash ? this.outputTxHash.getBytes() : Sha256Hash.ZERO_HASH.getBytes();
            baos.writeBytes(outputTxHashBytes, 0, outputTxHashBytes.length);
            const prevblockhashBytes = this.prevblockhash ? this.prevblockhash.getBytes() : Sha256Hash.ZERO_HASH.getBytes();
            baos.writeBytes(prevblockhashBytes, 0, prevblockhashBytes.length);
            baos.writeLong(this.chainlength);
            baos.writeInt(this.cancelRecords.size);
            for (const c of this.cancelRecords) {
                const bytes = c.getBytes();
                baos.writeBytes(bytes, 0, bytes.length);
            }
            baos.writeInt(this.remainderRecords.size);
            for (const c of this.remainderRecords) {
                const bytes = c.getBytes();
                baos.writeBytes(bytes, 0, bytes.length);
            }
            baos.writeInt(this.referencedBlocks.size);
            for (const c of this.referencedBlocks) {
                const bytes = c.getBytes();
                baos.writeBytes(bytes, 0, bytes.length);
            }
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        super.parseDIS(dis);
        this.contracttokenid = dis.readNBytesString();
        this.outputTxHash = Sha256Hash.wrap(dis.readBytes(32));
        this.prevblockhash = Sha256Hash.wrap(dis.readBytes(32));
        this.chainlength = dis.readLong();
        this.cancelRecords = new Set();
        const cancelRecordsSize = dis.readInt();
        for (let i = 0; i < cancelRecordsSize; i++) {
            const hash = Sha256Hash.wrap(dis.readBytes(32));
            if (hash !== null) {
                this.cancelRecords.add(hash);
            }
        }
        this.remainderRecords = new Set();
        const remainderRecordsSize = dis.readInt();
        for (let i = 0; i < remainderRecordsSize; i++) {
            const hash = Sha256Hash.wrap(dis.readBytes(32));
            if (hash !== null) {
                this.remainderRecords.add(hash);
            }
        }
        const blocksSize = dis.readInt();
        this.referencedBlocks = new Set();
        for (let i = 0; i < blocksSize; i++) {
            const hash = Sha256Hash.wrap(dis.readBytes(32));
            if (hash !== null) {
                this.referencedBlocks.add(hash);
            }
        }
        return this;
    }
    parseChecked(buf) {
        try {
            return this.parse(buf);
        }
        catch (e) {
            throw new Error(e);
        }
    }
    parse(buf) {
        const bain = new DataInputStream(new Uint8Array(buf));
        try {
            this.parseDIS(bain);
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    getOutputTxHash() {
        return this.outputTxHash;
    }
    getOutputTx() {
        return this.outputTx;
    }
    setOutputTx(outputTx) {
        this.outputTx = outputTx;
    }
    getContracttokenid() {
        return this.contracttokenid;
    }
    setContracttokenid(contracttokenid) {
        this.contracttokenid = contracttokenid;
    }
    getPrevblockhash() {
        return this.prevblockhash;
    }
    setPrevblockhash(prevblockhash) {
        this.prevblockhash = prevblockhash;
    }
    getCancelRecords() {
        return this.cancelRecords;
    }
    setCancelRecords(cancelRecords) {
        this.cancelRecords = cancelRecords;
    }
    getRemainderRecords() {
        return this.remainderRecords;
    }
    setRemainderRecords(remainderRecords) {
        this.remainderRecords = remainderRecords;
    }
    getRemainderContractEventRecord() {
        return this.remainderContractEventRecord;
    }
    setRemainderContractEventRecord(remainderContractEventRecord) {
        this.remainderContractEventRecord = remainderContractEventRecord;
    }
    getReferencedBlocks() {
        return this.referencedBlocks;
    }
    setReferencedBlocks(referencedBlocks) {
        this.referencedBlocks = referencedBlocks;
    }
    getChainlength() {
        return this.chainlength;
    }
    setChainlength(chainlength) {
        this.chainlength = chainlength;
    }
    toString() {
        return ` [contracttokenid=${this.contracttokenid}, prevblockhash=${this.prevblockhash}` +
            `, referencedBlocks=${Array.from(this.referencedBlocks).map(h => h.toString())}` +
            `, outputTxHash=${this.outputTxHash}, cancelRecords=${Array.from(this.cancelRecords).map(h => h.toString())}` +
            `, remainderRecords=${Array.from(this.remainderRecords).map(h => h.toString())}, outputTx=${this.outputTx}` +
            `, remainderContractEventRecord=${this.remainderContractEventRecord ? Array.from(this.remainderContractEventRecord).map(r => r.toString()) : 'null'}` +
            `, chainlength=${this.chainlength}]`;
    }
}
