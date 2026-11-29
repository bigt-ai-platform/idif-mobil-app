export declare class MyHomeAddress {
    private country;
    private province;
    private city;
    private street;
    private email;
    private remark;
    toByteArray(): Uint8Array;
    parse(buf: Uint8Array): MyHomeAddress;
    getCountry(): string | null;
    setCountry(country: string | null): void;
    getProvince(): string | null;
    setProvince(province: string | null): void;
    getCity(): string | null;
    setCity(city: string | null): void;
    getStreet(): string | null;
    setStreet(street: string | null): void;
    getEmail(): string | null;
    setEmail(email: string | null): void;
    getRemark(): string | null;
    setRemark(remark: string | null): void;
}
//# sourceMappingURL=MyHomeAddress.d.ts.map