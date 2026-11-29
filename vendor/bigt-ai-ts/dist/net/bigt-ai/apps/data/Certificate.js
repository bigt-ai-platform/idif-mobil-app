// TypeScript translation of Certificate.java
// --- Functions translated from Java ---
export class CertificateClass {
    getDescription() {
        return this.description;
    }
    setDescription(description) {
        this.description = description;
    }
    getFile() {
        return this.file;
    }
    setFile(file) {
        this.file = file;
    }
    getFilename() {
        return this.filename;
    }
    setFilename(filename) {
        this.filename = filename;
    }
    getType() {
        return this.type;
    }
    setType(type) {
        this.type = type;
    }
    getCountrycode() {
        return this.countrycode;
    }
    setCountrycode(countrycode) {
        this.countrycode = countrycode;
    }
    // --- Serialization and parsing methods translated from Java ---
    toByteArray() {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const desc = this.description ?? '';
        const type = this.type ?? '';
        const country = this.countrycode ?? '';
        const filename = this.filename ?? '';
        const file = this.file ? Array.from(this.file) : [];
        // Simple JSON-based serialization for demonstration
        const obj = { desc, type, country, filename, file };
        return new TextEncoder().encode(JSON.stringify(obj));
    }
    static parse(buf) {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const json = new TextDecoder().decode(buf);
        const obj = JSON.parse(json);
        const cert = new CertificateClass();
        cert.description = obj.desc;
        cert.type = obj.type;
        cert.countrycode = obj.country;
        cert.filename = obj.filename;
        cert.file = obj.file ? new Uint8Array(obj.file) : undefined;
        return cert;
    }
}
