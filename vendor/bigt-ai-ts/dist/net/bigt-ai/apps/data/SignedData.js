// TypeScript translation of SignedData.java
// --- Functions translated from Java ---
export class SignedDataClass {
    verify(ecKey) {
        // Implement ECKey.fromPublicOnly(signerpubkey).verifyMessage(serializedData, signature)
        return ecKey.verifyMessage(this.serializedData, this.signature);
    }
    signMessage(ecKey) {
        this.signature = ecKey.signMessage(this.serializedData);
    }
    setSerializedData(byteData) {
        this.serializedData = Array.from(byteData).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // Stub: encryptToMemo
    encryptToMemo(userkey) {
        // TODO: Implement ECIES encryption and MemoInfo logic
        throw new Error('encryptToMemo not implemented');
    }
    // Stub: decryptFromMemo
    static decryptFromMemo(userkey, memoInfo) {
        // TODO: Implement ECIES decryption and MemoInfo logic
        throw new Error('decryptFromMemo not implemented');
    }
    // Stub: toTokenKeyValues
    toTokenKeyValues(key, userkey) {
        // TODO: Implement ECIES encryption and TokenKeyValues logic
        throw new Error('toTokenKeyValues not implemented');
    }
    // signData method
    signData(signkey, originalData, dataClassname) {
        this.setSerializedData(originalData);
        this.signerpubkey = signkey.getPubKey();
        this.dataClassName = dataClassname;
        this.signMessage(signkey);
    }
    // --- Serialization and parsing methods translated from Java ---
    toByteArray() {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const dataClassName = this.dataClassName ?? '';
        const serializedData = this.serializedData ?? '';
        const signerpubkey = this.signerpubkey ? Array.from(this.signerpubkey) : [];
        const signature = this.signature ?? '';
        const validtodate = this.validtodate ?? null;
        const obj = { dataClassName, serializedData, signerpubkey, signature, validtodate };
        return new TextEncoder().encode(JSON.stringify(obj));
    }
    static parse(buf) {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const json = new TextDecoder().decode(buf);
        const obj = JSON.parse(json);
        const sdata = new SignedDataClass();
        sdata.dataClassName = obj.dataClassName;
        sdata.serializedData = obj.serializedData;
        sdata.signerpubkey = obj.signerpubkey ? new Uint8Array(obj.signerpubkey) : undefined;
        sdata.signature = obj.signature;
        sdata.validtodate = obj.validtodate;
        return sdata;
    }
    // Getters and setters
    getSignature() {
        return this.signature;
    }
    setSignature(signature) {
        this.signature = signature;
    }
    getSerializedData() {
        return this.serializedData;
    }
    setSerializedDataString(serializedData) {
        this.serializedData = serializedData;
    }
    getDataClassName() {
        return this.dataClassName;
    }
    setDataClassName(dataClassName) {
        this.dataClassName = dataClassName;
    }
    getSignerpubkey() {
        return this.signerpubkey;
    }
    setSignerpubkey(signerpubkey) {
        this.signerpubkey = signerpubkey;
    }
    getValidtodate() {
        return this.validtodate;
    }
    setValidtodate(validtodate) {
        this.validtodate = validtodate;
    }
}
