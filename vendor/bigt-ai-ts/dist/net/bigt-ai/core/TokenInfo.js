import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
import { Token } from './Token.js';
import { MultiSignAddress } from './MultiSignAddress.js';
export class TokenInfo {
    constructor() {
        this.token = null;
        this.multiSignAddresses = [];
        this.multiSignAddresses = [];
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        if (this.token != null) {
            const tokenBytes = this.token.toByteArray();
            baos.writeInt(tokenBytes.length);
            baos.writeBytes(new Uint8Array(tokenBytes), 0, tokenBytes.length);
        }
        else {
            baos.writeInt(0);
        }
        baos.writeInt(this.multiSignAddresses.length);
        for (const addr of this.multiSignAddresses) {
            const addrBytes = addr.toByteArray();
            baos.writeInt(addrBytes.length);
            baos.writeBytes(new Uint8Array(addrBytes), 0, addrBytes.length);
        }
        baos.close();
        return baos.toByteArray();
    }
    parse(buf) {
        const dis = new DataInputStream(buf);
        const tokenLen = dis.readInt();
        if (tokenLen > 0) {
            const tokenBytes = dis.readBytes(tokenLen);
            this.token = new Token().parse(tokenBytes);
        }
        const numAddresses = dis.readInt();
        this.multiSignAddresses = [];
        for (let i = 0; i < numAddresses; i++) {
            const addrLen = dis.readInt();
            const addrBytes = dis.readBytes(addrLen);
            this.multiSignAddresses.push(MultiSignAddress.parse(addrBytes));
        }
        dis.close();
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
    getToken() {
        return this.token;
    }
    setToken(token) {
        this.token = token;
    }
    getMultiSignAddresses() {
        return this.multiSignAddresses;
    }
    setMultiSignAddresses(multiSignAddresses) {
        this.multiSignAddresses = multiSignAddresses;
    }
    toString() {
        return `TokenInfo [tokens=${this.token}, multiSignAddresses=${this.multiSignAddresses}]`;
    }
}
