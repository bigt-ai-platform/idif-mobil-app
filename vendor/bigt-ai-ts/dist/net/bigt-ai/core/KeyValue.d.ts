import { DataInputStream } from '../utils/DataInputStream';
export declare class KeyValue {
    private key;
    private value;
    constructor(key?: string, value?: string);
    getKey(): string;
    setKey(key: string): void;
    getValue(): string;
    setValue(value: string): void;
    toByteArray(): Uint8Array;
    parseDIS(dis: DataInputStream): KeyValue;
    parse(buf: Uint8Array): KeyValue;
}
//# sourceMappingURL=KeyValue.d.ts.map