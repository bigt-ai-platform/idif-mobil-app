import { DataInputStream } from '../utils/DataInputStream';
export declare class Contact {
    private name;
    private address;
    getName(): string;
    setName(name: string): void;
    getAddress(): string;
    setAddress(address: string): void;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): this;
    parse(buf: Uint8Array): this;
}
//# sourceMappingURL=Contact.d.ts.map