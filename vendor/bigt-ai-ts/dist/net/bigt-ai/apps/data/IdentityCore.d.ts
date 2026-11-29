export interface IdentityCore {
    surname?: string;
    forenames?: string;
    nationality?: string;
    dateofbirth?: string;
    sex?: string;
    placeofbirth?: string;
    dateofissue?: string;
    dateofexpiry?: string;
    authority?: string;
}
export declare class IdentityCoreClass {
    surname?: string;
    forenames?: string;
    nationality?: string;
    dateofbirth?: string;
    sex?: string;
    placeofbirth?: string;
    dateofissue?: string;
    dateofexpiry?: string;
    authority?: string;
    nameatbirth?: string;
    getSurname(): string | undefined;
    setSurname(surname: string): void;
    getForenames(): string | undefined;
    setForenames(forenames: string): void;
    getNationality(): string | undefined;
    setNationality(nationality: string): void;
    getDateofbirth(): string | undefined;
    setDateofbirth(dateofbirth: string): void;
    getSex(): string | undefined;
    setSex(sex: string): void;
    getPlaceofbirth(): string | undefined;
    setPlaceofbirth(placeofbirth: string): void;
    getDateofissue(): string | undefined;
    setDateofissue(dateofissue: string): void;
    getDateofexpiry(): string | undefined;
    setDateofexpiry(dateofexpiry: string): void;
    getAuthority(): string | undefined;
    setAuthority(authority: string): void;
    getNameatbirth(): string | undefined;
    setNameatbirth(nameatbirth: string): void;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): IdentityCoreClass;
}
//# sourceMappingURL=IdentityCore.d.ts.map