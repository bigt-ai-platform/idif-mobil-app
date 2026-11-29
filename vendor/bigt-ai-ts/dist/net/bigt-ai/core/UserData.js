export class UserData {
    constructor() {
        this.blockhash = null;
        this.dataclassname = null;
        this.pubKey = null;
        this.data = null;
        this.blocktype = 0;
    }
    getBlocktype() {
        return this.blocktype;
    }
    setBlocktype(blocktype) {
        this.blocktype = blocktype;
    }
    getBlockhash() {
        return this.blockhash;
    }
    setBlockhash(blockhash) {
        this.blockhash = blockhash;
    }
    getDataclassname() {
        return this.dataclassname;
    }
    setDataclassname(dataclassname) {
        this.dataclassname = dataclassname;
    }
    getPubKey() {
        return this.pubKey;
    }
    setPubKey(pubKey) {
        this.pubKey = pubKey;
    }
    getData() {
        return this.data;
    }
    setData(data) {
        this.data = data;
    }
}
