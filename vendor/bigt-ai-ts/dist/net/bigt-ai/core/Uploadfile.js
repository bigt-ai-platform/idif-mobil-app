import { Utils } from '../utils/Utils.js';
export class Uploadfile {
    constructor() {
        this.name = null;
        this.maxsize = 0;
        this.fileinfo = null;
        this.fileinfoHex = null;
    }
    getName() {
        return this.name;
    }
    setName(name) {
        this.name = name;
    }
    getMaxsize() {
        return this.maxsize;
    }
    setMaxsize(maxsize) {
        this.maxsize = maxsize;
    }
    getFileinfo() {
        return this.fileinfo;
    }
    setFileinfo(fileinfo) {
        this.fileinfo = fileinfo;
        this.fileinfoHex = fileinfo ? Utils.HEX.encode(fileinfo) : null;
    }
    getFileinfoHex() {
        return this.fileinfoHex;
    }
    setFileinfoHex(fileinfoHex) {
        this.fileinfoHex = fileinfoHex;
        this.fileinfo = fileinfoHex ? Utils.HEX.decode(fileinfoHex) : null;
    }
}
