import { DataInputStream } from '../utils/DataInputStream.js';
import { UnsafeByteArrayOutputStream } from './UnsafeByteArrayOutputStream.js';
export class MyHomeAddress {
    constructor() {
        this.country = null;
        this.province = null;
        this.city = null;
        this.street = null;
        this.email = null;
        this.remark = null;
    }
    toByteArray() {
        const baos = new UnsafeByteArrayOutputStream();
        try {
            baos.writeNBytesString(this.country);
            baos.writeNBytesString(this.province);
            baos.writeNBytesString(this.city);
            baos.writeNBytesString(this.street);
            baos.writeNBytesString(this.email);
            baos.writeNBytesString(this.remark);
            baos.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return baos.toByteArray();
    }
    parse(buf) {
        const bain = new DataInputStream(new Uint8Array(buf));
        try {
            const readOptionalString = () => {
                const hasValue = bain.readBoolean();
                if (hasValue) {
                    const length = bain.readInt();
                    const bytes = bain.readBytes(length);
                    return new TextDecoder('utf-8').decode(bytes);
                }
                else {
                    return null;
                }
            };
            this.country = readOptionalString();
            this.province = readOptionalString();
            this.city = readOptionalString();
            this.street = readOptionalString();
            this.email = readOptionalString();
            this.remark = readOptionalString();
            bain.close();
        }
        catch (e) {
            throw new Error(e);
        }
        return this;
    }
    getCountry() {
        return this.country;
    }
    setCountry(country) {
        this.country = country;
    }
    getProvince() {
        return this.province;
    }
    setProvince(province) {
        this.province = province;
    }
    getCity() {
        return this.city;
    }
    setCity(city) {
        this.city = city;
    }
    getStreet() {
        return this.street;
    }
    setStreet(street) {
        this.street = street;
    }
    getEmail() {
        return this.email;
    }
    setEmail(email) {
        this.email = email;
    }
    getRemark() {
        return this.remark;
    }
    setRemark(remark) {
        this.remark = remark;
    }
}
