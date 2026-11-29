import { Sha256Hash } from './Sha256Hash.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class ContractEventCancelInfo {
    constructor(initialBlockHash) {
        this.blockHash = null;
        if (initialBlockHash) {
            this.blockHash = initialBlockHash;
        }
    }
    getBlockHash() {
        return this.blockHash;
    }
    setBlockHash(blockHash) {
        this.blockHash = blockHash;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            const bytes = this.blockHash === null ? Sha256Hash.ZERO_HASH.getBytes() : this.blockHash.getBytes();
            baos.writeBytes(bytes, 0, bytes.length);
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parseDIS(dis) {
        const buf = dis.readBytes(Sha256Hash.ZERO_HASH.getBytes().length);
        this.blockHash = Sha256Hash.wrap(buf);
        return this;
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
    parseChecked(buf) {
        try {
            return this.parse(buf);
        }
        catch (e) {
            throw new Error(e);
        }
    }
}
