// TypeScript translation of IdentityCore.java
// --- Functions translated from Java ---
export class IdentityCoreClass {
    getSurname() { return this.surname; }
    setSurname(surname) { this.surname = surname; }
    getForenames() { return this.forenames; }
    setForenames(forenames) { this.forenames = forenames; }
    getNationality() { return this.nationality; }
    setNationality(nationality) { this.nationality = nationality; }
    getDateofbirth() { return this.dateofbirth; }
    setDateofbirth(dateofbirth) { this.dateofbirth = dateofbirth; }
    getSex() { return this.sex; }
    setSex(sex) { this.sex = sex; }
    getPlaceofbirth() { return this.placeofbirth; }
    setPlaceofbirth(placeofbirth) { this.placeofbirth = placeofbirth; }
    getDateofissue() { return this.dateofissue; }
    setDateofissue(dateofissue) { this.dateofissue = dateofissue; }
    getDateofexpiry() { return this.dateofexpiry; }
    setDateofexpiry(dateofexpiry) { this.dateofexpiry = dateofexpiry; }
    getAuthority() { return this.authority; }
    setAuthority(authority) { this.authority = authority; }
    getNameatbirth() { return this.nameatbirth; }
    setNameatbirth(nameatbirth) { this.nameatbirth = nameatbirth; }
    // --- Serialization and parsing methods translated from Java ---
    toByteArray() {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const surname = this.surname ?? '';
        const forenames = this.forenames ?? '';
        const nationality = this.nationality ?? '';
        const dateofbirth = this.dateofbirth ?? '';
        const sex = this.sex ?? '';
        const placeofbirth = this.placeofbirth ?? '';
        const dateofissue = this.dateofissue ?? '';
        const dateofexpiry = this.dateofexpiry ?? '';
        const authority = this.authority ?? '';
        const nameatbirth = this.nameatbirth ?? '';
        const obj = { surname, forenames, nationality, dateofbirth, sex, placeofbirth, dateofissue, dateofexpiry, authority, nameatbirth };
        return new TextEncoder().encode(JSON.stringify(obj));
    }
    static parse(buf) {
        // NOTE: This is a simplified version. For full compatibility, use a binary serialization library.
        const json = new TextDecoder().decode(buf);
        const obj = JSON.parse(json);
        const core = new IdentityCoreClass();
        core.surname = obj.surname;
        core.forenames = obj.forenames;
        core.nationality = obj.nationality;
        core.dateofbirth = obj.dateofbirth;
        core.sex = obj.sex;
        core.placeofbirth = obj.placeofbirth;
        core.dateofissue = obj.dateofissue;
        core.dateofexpiry = obj.dateofexpiry;
        core.authority = obj.authority;
        core.nameatbirth = obj.nameatbirth;
        return core;
    }
}
