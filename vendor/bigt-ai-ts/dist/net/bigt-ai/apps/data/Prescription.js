// --- Functions translated from Java ---
export class PrescriptionClass {
    getPrescription() { return this.prescription; }
    setPrescription(prescription) { this.prescription = prescription; }
    getFile() { return this.file; }
    setFile(file) { this.file = file; }
    getFilename() { return this.filename; }
    setFilename(filename) { this.filename = filename; }
    getCoins() { return this.coins; }
    setCoins(coins) { this.coins = coins; }
    getType() { return this.type; }
    setType(type) { this.type = type; }
    getCountrycode() { return this.countrycode; }
    setCountrycode(countrycode) { this.countrycode = countrycode; }
    // --- Serialization and parsing methods translated from Java ---
    toByteArray() {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const prescription = this.prescription ?? '';
        const type = this.type ?? '';
        const countrycode = this.countrycode ?? '';
        const filename = this.filename ?? '';
        const file = this.file ? Array.from(this.file) : [];
        const coins = this.coins ? this.coins.map((c) => ({ value: c.value, tokenid: c.tokenid })) : [];
        const obj = { prescription, type, countrycode, filename, file, coins };
        return new TextEncoder().encode(JSON.stringify(obj));
    }
    static parse(buf) {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const json = new TextDecoder().decode(buf);
        const obj = JSON.parse(json);
        const pres = new PrescriptionClass();
        pres.prescription = obj.prescription;
        pres.type = obj.type;
        pres.countrycode = obj.countrycode;
        pres.filename = obj.filename;
        pres.file = obj.file ? new Uint8Array(obj.file) : undefined;
        pres.coins = obj.coins;
        return pres;
    }
}
