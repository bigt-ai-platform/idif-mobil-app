export interface Certificate {
    description?: string;
    type?: string;
    countrycode?: string;
    filename?: string;
    file?: Uint8Array;
}
export declare class CertificateClass {
    description?: string;
    type?: string;
    countrycode?: string;
    filename?: string;
    file?: Uint8Array;
    getDescription(): string | undefined;
    setDescription(description: string): void;
    getFile(): Uint8Array | undefined;
    setFile(file: Uint8Array): void;
    getFilename(): string | undefined;
    setFilename(filename: string): void;
    getType(): string | undefined;
    setType(type: string): void;
    getCountrycode(): string | undefined;
    setCountrycode(countrycode: string): void;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): CertificateClass;
}
//# sourceMappingURL=Certificate.d.ts.map