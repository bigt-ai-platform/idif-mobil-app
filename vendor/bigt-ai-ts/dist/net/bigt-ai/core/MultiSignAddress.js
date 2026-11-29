import { Sha256Hash } from './Sha256Hash.js';
import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class MultiSignAddress {
    getPosIndex() {
        return this.posIndex;
    }
    setPosIndex(posIndex) {
        this.posIndex = posIndex;
    }
    getPubKeyHex() {
        return this.pubKeyHex;
    }
    setPubKeyHex(pubKeyHex) {
        this.pubKeyHex = pubKeyHex;
    }
    getTokenid() {
        return this.tokenid;
    }
    setTokenid(tokenid) {
        this.tokenid = tokenid;
    }
    getAddress() {
        return this.address;
    }
    setAddress(address) {
        this.address = address;
    }
    getBlockhash() {
        return this.blockhash;
    }
    setBlockhash(blockhash) {
        this.blockhash = blockhash;
    }
    getTokenHolder() {
        return this.tokenHolder;
    }
    setTokenHolder(tokenHolder) {
        this.tokenHolder = tokenHolder;
    }
    constructor(tokenid, address, pubKeyHex, tokenHolder) {
        this.blockhash = null;
        this.tokenid = null;
        this.address = null;
        this.pubKeyHex = null;
        this.posIndex = 0;
        this.tokenHolder = 0;
        if (tokenid)
            this.tokenid = tokenid;
        if (address)
            this.address = address;
        if (pubKeyHex)
            this.pubKeyHex = pubKeyHex;
        if (tokenHolder !== undefined)
            this.tokenHolder = tokenHolder;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        baos.writeNBytesString(this.tokenid);
        baos.writeNBytesString(this.address);
        baos.writeNBytesString(this.pubKeyHex);
        baos.writeInt(this.posIndex);
        baos.writeInt(this.tokenHolder);
        if (this.blockhash != null) {
            baos.writeBoolean(true);
            baos.writeBytes(this.blockhash.getBytes(), 0, 32);
        }
        else {
            baos.writeBoolean(false);
        }
        baos.close();
        return baos.toByteArray();
    }
    static parse(buf) {
        const dis = new DataInputStream(buf);
        const addr = new MultiSignAddress();
        addr.tokenid = dis.readNBytesString();
        addr.address = dis.readNBytesString();
        addr.pubKeyHex = dis.readNBytesString();
        addr.posIndex = dis.readInt();
        addr.tokenHolder = dis.readInt();
        if (dis.readBoolean()) {
            addr.blockhash = Sha256Hash.wrap(dis.readBytes(32));
        }
        dis.close();
        return addr;
    }
    static parseDIS(dis) {
        const addr = new MultiSignAddress();
        addr.tokenid = dis.readNBytesString();
        addr.address = dis.readNBytesString();
        addr.pubKeyHex = dis.readNBytesString();
        addr.posIndex = dis.readInt();
        addr.tokenHolder = dis.readInt();
        if (dis.readBoolean()) {
            addr.blockhash = Sha256Hash.wrap(dis.readBytes(32));
        }
        return addr;
    }
    toString() {
        return `MultiSignAddress [blockhash=${this.blockhash}, tokenid=${this.tokenid}, address=${this.address}` +
            `, pubKeyHex=${this.pubKeyHex}, posIndex=${this.posIndex}, tokenHolder=${this.tokenHolder}]`;
    }
}
