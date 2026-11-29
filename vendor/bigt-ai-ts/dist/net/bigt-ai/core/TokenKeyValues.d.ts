import { KeyValue } from './KeyValue';
export declare class TokenKeyValues {
    private keyvalues;
    addKeyvalue(kv: KeyValue): void;
    toByteArray(): Uint8Array;
    static parse(buf: Uint8Array): TokenKeyValues;
    getKeyvalues(): KeyValue[] | null;
}
//# sourceMappingURL=TokenKeyValues.d.ts.map